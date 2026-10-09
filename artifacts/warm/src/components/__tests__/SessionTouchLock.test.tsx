import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SessionTouchLock from '../SessionTouchLock';

function pointer(element: Element, type: string, id = 1, primary = true) {
  const event = new Event(type, { bubbles: true });
  Object.defineProperties(event, {
    pointerId: { value: id }, isPrimary: { value: primary },
  });
  fireEvent(element, event);
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('session touch lock', () => {
  it('requires a complete hold, release, and a separate confirmation press', () => {
    const unlock = vi.fn();
    render(<SessionTouchLock pinState="pinned" remaining={300} onUnlock={unlock} />);
    const hold = screen.getByRole('button');
    pointer(hold, 'pointerdown');
    act(() => vi.advanceTimersByTime(3000));
    const confirm = screen.getByRole('button', { name: 'Confirmar desbloqueo' });
    expect(confirm).toBeDisabled();
    pointer(confirm, 'pointerup');
    fireEvent.click(confirm);
    expect(unlock).not.toHaveBeenCalled();
    pointer(confirm, 'pointerdown');
    pointer(confirm, 'pointerup');
    fireEvent.click(confirm);
    expect(unlock).toHaveBeenCalledOnce();
  });
  it('cancels an incomplete hold when the finger leaves', () => {
    render(<SessionTouchLock pinState="pinned" remaining={300} onUnlock={vi.fn()} />);
    const hold = screen.getByRole('button');
    pointer(hold, 'pointerdown');
    act(() => vi.advanceTimersByTime(2000));
    pointer(hold, 'pointerout');
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.queryByText('Confirmar desbloqueo')).not.toBeInTheDocument();
  });
  it('cancels on multi-touch and reports absent system protection', () => {
    render(<SessionTouchLock pinState="unprotected" remaining={300} onUnlock={vi.fn()} />);
    expect(screen.getByText(/La app NO está fijada/)).toBeInTheDocument();
    const hold = screen.getByRole('button');
    pointer(hold, 'pointerdown');
    act(() => vi.advanceTimersByTime(2000));
    pointer(hold, 'pointerdown', 2, false);
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.queryByText('Confirmar desbloqueo')).not.toBeInTheDocument();
  });
  it('returns to the hold step if confirmation expires', () => {
    render(<SessionTouchLock pinState="pinned" remaining={300} onUnlock={vi.fn()} />);
    pointer(screen.getByRole('button'), 'pointerdown');
    act(() => vi.advanceTimersByTime(3000));
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.getByRole('button', { name: /Mantener 3 segundos/ })).toBeInTheDocument();
  });
});
