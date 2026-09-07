import { Capacitor, registerPlugin } from '@capacitor/core';
import type { Intensity } from './heatEngine';

interface NativeHeatPluginDef {
  start(options: { intensity: Intensity }): Promise<{ workers: number }>;
  stop(): Promise<void>;
}

const NativeHeatPlugin = registerPlugin<NativeHeatPluginDef>('NativeHeatPlugin');

export function startNativeHeat(intensity: Intensity): void {
  if (!Capacitor.isNativePlatform()) return;
  void NativeHeatPlugin.start({ intensity }).catch(() => {
    // The WebView CPU/GPU engine remains active if the native extension fails.
  });
}

export function stopNativeHeat(): void {
  if (!Capacitor.isNativePlatform()) return;
  void NativeHeatPlugin.stop().catch(() => {});
}