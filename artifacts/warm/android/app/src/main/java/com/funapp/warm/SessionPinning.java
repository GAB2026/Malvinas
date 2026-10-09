package com.funapp.warm;

import android.app.ActivityManager;
import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.WindowManager;
import org.json.JSONObject;

/** Owns only pinning requested by Warmie, never a manually pinned task. */
final class SessionPinning {
    private final MainActivity activity;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private boolean owned;
    private int requestGeneration;

    SessionPinning(MainActivity activity) { this.activity = activity; }

    private boolean pinned() {
        ActivityManager manager = (ActivityManager) activity.getSystemService(Context.ACTIVITY_SERVICE);
        return manager != null && manager.getLockTaskModeState() == ActivityManager.LOCK_TASK_MODE_PINNED;
    }

    void request() {
        int generation = ++requestGeneration;
        if (pinned()) {
            emit("pinned");
            return;
        }
        try {
            activity.startLockTask();
            long started = SystemClock.elapsedRealtime();
            poll(generation, started);
        } catch (Exception e) {
            emit("unavailable");
        }
    }

    private void poll(int generation, long started) {
        handler.postDelayed(() -> {
            if (generation != requestGeneration || activity.isFinishing()) return;
            if (pinned()) {
                owned = true;
                emit("pinned");
                return;
            }
            long elapsed = SystemClock.elapsedRealtime() - started;
            // The OS confirmation owns focus. Wait until it is dismissed.
            if ((elapsed > 1500 && activity.hasWindowFocus()) || elapsed > 60000) {
                emit("unprotected");
                return;
            }
            poll(generation, started);
        }, 250);
    }

    void sessionChanged(boolean active) {
        if (active) {
            activity.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        } else {
            activity.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            release();
        }
    }

    void release() {
        requestGeneration++;
        if (owned) {
            try { activity.stopLockTask(); } catch (Exception ignored) {}
            owned = false;
        }
    }

    private void emit(String state) {
        if (activity.getBridge() == null || activity.getBridge().getWebView() == null) return;
        activity.getBridge().getWebView().evaluateJavascript(
            "window.dispatchEvent(new CustomEvent('warm-pinning',{detail:"
                + JSONObject.quote(state) + "}));", null);
    }
}
