export type PinState = 'pinned' | 'unprotected' | 'unavailable';

export function requestSessionPinning(): Promise<PinState> {
  const bridge = (window as unknown as {
    WarmBilling?: { requestSessionPinning?: () => void };
  }).WarmBilling;
  if (!bridge?.requestSessionPinning) return Promise.resolve('unavailable');
  const request = bridge.requestSessionPinning.bind(bridge);
  return new Promise(resolve => {
    let timer: ReturnType<typeof setTimeout>;
    const finish = (state: PinState) => {
      clearTimeout(timer);
      window.removeEventListener('warm-pinning', onResult);
      resolve(state);
    };
    const onResult = (event: Event) => {
      const state = (event as CustomEvent).detail;
      if (state === 'pinned' || state === 'unprotected' || state === 'unavailable') finish(state);
    };
    window.addEventListener('warm-pinning', onResult);
    timer = setTimeout(() => finish('unavailable'), 65000);
    try { request(); } catch { finish('unavailable'); }
  });
}
