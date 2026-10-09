import { afterEach, describe, expect, it, vi } from 'vitest';
import { requestSessionPinning } from '../sessionPinning';

afterEach(() => {
  delete (window as any).WarmBilling;
  vi.useRealTimers();
});

describe('session pinning confirmation', () => {
  it('does not claim protection without Android', async () => {
    expect(await requestSessionPinning()).toBe('unavailable');
  });
  it('waits for Android to confirm actual pinning', async () => {
    const request = vi.fn();
    (window as any).WarmBilling = { requestSessionPinning: request };
    const pending = requestSessionPinning();
    expect(request).toHaveBeenCalledOnce();
    window.dispatchEvent(new CustomEvent('warm-pinning', { detail: 'pinned' }));
    expect(await pending).toBe('pinned');
  });
  it('reports a rejected confirmation as unprotected', async () => {
    (window as any).WarmBilling = { requestSessionPinning: vi.fn() };
    const pending = requestSessionPinning();
    window.dispatchEvent(new CustomEvent('warm-pinning', { detail: 'unprotected' }));
    expect(await pending).toBe('unprotected');
  });
  it('reports bridge failures and timeouts without claiming protection', async () => {
    (window as any).WarmBilling = { requestSessionPinning: () => { throw new Error('unsupported'); } };
    expect(await requestSessionPinning()).toBe('unavailable');
    vi.useFakeTimers();
    (window as any).WarmBilling = { requestSessionPinning: vi.fn() };
    const pending = requestSessionPinning();
    vi.advanceTimersByTime(65000);
    expect(await pending).toBe('unavailable');
  });
});
