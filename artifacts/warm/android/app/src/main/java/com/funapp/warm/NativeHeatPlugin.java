package com.funapp.warm;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.ArrayList;
import java.util.List;

/**
 * Experimental native CPU load used in addition to the WebView CPU/GPU engine.
 *
 * Each thread mixes floating-point, integer and cache-buffer work. Android can
 * still throttle frequencies normally; this code never changes device thermal
 * policy or requests privileged access.
 */
@CapacitorPlugin(name = "NativeHeatPlugin")
public class NativeHeatPlugin extends Plugin {
    private final Object lock = new Object();
    private final List<Thread> workers = new ArrayList<>();
    private volatile boolean running = false;
    private volatile double dutyCycle = 1.0;
    private volatile long generation = 0;

    @PluginMethod
    public void start(PluginCall call) {
        String intensity = call.getString("intensity", "high");
        int cores = Math.max(2, Runtime.getRuntime().availableProcessors());
        int requested;

        if ("low".equals(intensity)) {
            requested = Math.max(1, Math.round(cores * 0.35f));
            dutyCycle = 0.45;
        } else if ("medium".equals(intensity)) {
            requested = Math.max(1, Math.round(cores * 0.60f));
            dutyCycle = 0.70;
        } else {
            // A small oversubscription keeps heterogeneous efficiency cores busy
            // when WebView workers are preferentially scheduled on performance cores.
            requested = Math.min(cores + 2, 12);
            dutyCycle = 1.0;
        }

        synchronized (lock) {
            stopLocked();
            running = true;
            final long workerGeneration = generation;
            for (int i = 0; i < requested; i++) {
                Thread worker = new Thread(
                    () -> burnLoop(workerGeneration),
                    "warm-native-" + i
                );
                worker.setPriority(Thread.MAX_PRIORITY);
                workers.add(worker);
                worker.start();
            }
        }

        JSObject result = new JSObject();
        result.put("workers", requested);
        call.resolve(result);
    }

    @PluginMethod
    public void stop(PluginCall call) {
        synchronized (lock) {
            stopLocked();
        }
        call.resolve();
    }

    private void burnLoop(long workerGeneration) {
        final double[] cache = new double[65536]; // 512 KiB per worker
        for (int i = 0; i < cache.length; i++) cache[i] = i * 0.00001 + 1.0;

        double a = 1.000001, b = 0.999999, c = 1.000003, d = 0.999997;
        long integerMix = 0x12345678L;
        int cursor = 0;
        final long periodNs = 500_000_000L;

        while (running && generation == workerGeneration && !Thread.currentThread().isInterrupted()) {
            long periodStart = System.nanoTime();
            long busyUntil = periodStart + (long) (periodNs * dutyCycle);

            while (running && generation == workerGeneration && System.nanoTime() < busyUntil) {
                for (int i = 0; i < 4096; i++) {
                    a = Math.fma(a, 1.000000119, b * 0.999999881);
                    b = Math.fma(b, 0.999999763, c * 1.000000237);
                    c = Math.fma(c, 1.000000357, d * 0.999999643);
                    d = Math.fma(d, 0.999999523, a * 1.000000477);
                    integerMix = integerMix * 1664525L + 1013904223L;
                    cache[cursor] = a + c + (integerMix & 255L) * 1e-12;
                    d += cache[(cursor + 17) & 65535] * 1e-12;
                    cursor = (cursor + 1) & 65535;

                    if (a > 4.0 || a < 0.25) a = 1.000001;
                    if (b > 4.0 || b < 0.25) b = 0.999999;
                    if (c > 4.0 || c < 0.25) c = 1.000003;
                    if (d > 4.0 || d < 0.25) d = 0.999997;
                }
            }

            long sleepNs = periodStart + periodNs - System.nanoTime();
            if (sleepNs > 0 && dutyCycle < 1.0) {
                try {
                    Thread.sleep(sleepNs / 1_000_000L, (int) (sleepNs % 1_000_000L));
                } catch (InterruptedException ignored) {
                    Thread.currentThread().interrupt();
                }
            }
        }

        // Observable use prevents an optimizing runtime from treating the loop
        // as having no externally relevant result.
        if (a + b + c + d + cache[cursor] == Double.MIN_VALUE) {
            android.util.Log.d("WarmNativeHeat", "checksum");
        }
    }

    private void stopLocked() {
        running = false;
        generation++;
        for (Thread worker : workers) worker.interrupt();
        workers.clear();
    }

    @Override
    protected void handleOnDestroy() {
        synchronized (lock) {
            stopLocked();
        }
        super.handleOnDestroy();
    }
}