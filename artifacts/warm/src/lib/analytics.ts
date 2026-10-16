import { Capacitor } from '@capacitor/core';

type AnalyticsData = Record<string, string | number | boolean>;
type WarmEvent =
  | 'session_started'
  | 'session_ended'
  | 'warmup_completed'
  | 'duration_selected'
  | 'session_controls_unlocked';

declare global {
  interface Window {
    umami?: {
      track(name: string, data?: AnalyticsData): void | Promise<unknown>;
    };
  }
}

/** Replit injects the tracker on published websites, never in the Android APK. */
export function trackEvent(name: WarmEvent, data?: AnalyticsData): void {
  if (typeof window === 'undefined') return;
  try {
    if (Capacitor.isNativePlatform()) return;
    const result = window.umami?.track(name, data);
    // A failed analytics request must never affect session controls.
    if (result && typeof result.catch === 'function') void result.catch(() => {});
  } catch {
    // Optional telemetry must never interrupt the application.
  }
}
