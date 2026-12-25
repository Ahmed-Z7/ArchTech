/** Clicks whatever is at a screen point. Used by pinch-tap and by point-and-hold. */
export const TAP_ID = 77;
export function tapAt(x: number, y: number) {
  const el = document.elementFromPoint(x, y);
  if (!el) return;
  if (el instanceof HTMLCanvasElement) {
    const o = { clientX: x, clientY: y, bubbles: true, pointerId: TAP_ID, button: 0 };
    for (const t of ['pointermove', 'pointerdown', 'pointerup']) el.dispatchEvent(new PointerEvent(t, o));
    el.dispatchEvent(new MouseEvent('click', o));
  } else (el.closest('button, a, label, summary') as HTMLElement | null)?.click();
}
