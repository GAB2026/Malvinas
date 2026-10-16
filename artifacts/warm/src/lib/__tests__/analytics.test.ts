import { afterEach, describe, expect, it, vi } from 'vitest';
import { Capacitor } from '@capacitor/core';
import { trackEvent } from '../analytics';

afterEach(() => { delete window.umami; vi.restoreAllMocks(); });

describe('optional website analytics', () => {
  it('is safe without an injected tracker', () => {
    expect(() => trackEvent('session_started')).not.toThrow();
  });
  it('forwards event names and dimensions', () => {
    const track = vi.fn();
    window.umami = { track };
    trackEvent('session_started', { duration_minutes: 5, intensity: 'high' });
    expect(track).toHaveBeenCalledWith('session_started', { duration_minutes: 5, intensity: 'high' });
  });
  it('does not send events from installed Android apps', () => {
    const track = vi.fn();
    window.umami = { track };
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    trackEvent('session_started');
    expect(track).not.toHaveBeenCalled();
  });
  it('isolates synchronous and asynchronous tracker failures', async () => {
    window.umami = { track: () => { throw new Error('blocked'); } };
    expect(() => trackEvent('session_ended')).not.toThrow();
    window.umami = { track: () => Promise.reject(new Error('offline')) };
    trackEvent('session_ended');
    await Promise.resolve();
  });
});
