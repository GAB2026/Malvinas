import React, { useEffect, useRef, useState } from 'react';
import type { PinState } from '@/lib/heat/sessionPinning';

export default function SessionTouchLock({ pinState, remaining, onUnlock }: {
  pinState: PinState; remaining: number; onUnlock: () => void;
}) {
  const [progress, setProgress] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const [released, setReleased] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const pointer = useRef<number | null>(null);
  const confirmPress = useRef(false);
  const clearHold = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    pointer.current = null;
    setProgress(0);
  };
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);
  useEffect(() => {
    if (!confirm) return;
    const id = setTimeout(() => setConfirm(false), 5000);
    return () => clearTimeout(id);
  }, [confirm]);
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-6"
      style={{ touchAction: 'none', userSelect: 'none' }}
      onContextMenu={e => e.preventDefault()}
      onPointerUp={() => { if (confirm) setReleased(true); }}
      onPointerDownCapture={e => {
        if (pointer.current !== null && pointer.current !== e.pointerId) clearHold();
      }}>
      <section className="w-full max-w-sm rounded-3xl border border-orange-500/30 bg-[#1c1108] p-7 text-center text-white">
        <h2 className="text-xl font-semibold">Sesión protegida contra roces</h2>
        <p className="mt-3 text-sm text-orange-100/80">
          {pinState === 'pinned'
            ? 'Android confirmó la fijación de Warmie.'
            : 'La app NO está fijada. Los gestos de Android todavía pueden interrumpir la sesión.'}
        </p>
        <p className="my-5 font-mono text-3xl">
          {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}
        </p>
        <p className="mb-5 text-sm text-orange-100/70">Retirá el teléfono del cuerpo para usar los controles.</p>
        {!confirm ? (
          <button className="w-full rounded-xl bg-orange-600 p-4 font-medium"
            onPointerDown={e => {
              if (!e.isPrimary || pointer.current !== null) return;
              pointer.current = e.pointerId;
              const started = performance.now();
              timer.current = setInterval(() => {
                const value = Math.min(1, (performance.now() - started) / 3000);
                setProgress(value);
                if (value === 1) {
                  clearHold();
                  setReleased(false);
                  confirmPress.current = false;
                  setConfirm(true);
                }
              }, 50);
            }}
            onPointerUp={clearHold} onPointerCancel={clearHold} onPointerLeave={clearHold}>
            Mantener 3 segundos para desbloquear
            <span className="mt-3 block h-1 rounded bg-black/30">
              <span className="block h-1 rounded bg-white" style={{ width: `${progress * 100}%` }} />
            </span>
          </button>
        ) : (
          <button disabled={!released} className="w-full rounded-xl bg-orange-600 p-4 font-medium disabled:opacity-50"
            onPointerDown={() => { confirmPress.current = released; }}
            onClick={() => { if (released && confirmPress.current) onUnlock(); }}>
            Confirmar desbloqueo
          </button>
        )}
        <p className="mt-4 text-xs text-orange-100/60">Desbloquear controles no detiene el calor ni quita la fijación. Se liberan al terminar la sesión.</p>
      </section>
    </div>
  );
}
