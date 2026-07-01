// Classifies pointer interactions on the canvas into tap / hold / drag so the
// orbit control and the game actions can coexist:
//   - move beyond MOVE_THRESHOLD px  -> drag (left to OrbitControls; no action)
//   - still for longer than HOLD_MS  -> hold (fires onHold, reveals)
//   - quick press/release, no move   -> tap  (fires onTap, flags/first-reveal)
const MOVE_THRESHOLD = 10;
const HOLD_MS = 380;

export interface GestureHandlers {
  onTap: (x: number, y: number) => void;
  onHold: (x: number, y: number) => void;
}

export function attachGestures(el: HTMLElement, handlers: GestureHandlers): () => void {
  let startX = 0;
  let startY = 0;
  let moved = false;
  let held = false;
  let activeId: number | null = null;
  let holdTimer: number | null = null;

  const clearHold = () => {
    if (holdTimer !== null) {
      clearTimeout(holdTimer);
      holdTimer = null;
    }
  };

  const onDown = (e: PointerEvent) => {
    if (activeId !== null) return; // ignore multi-touch (pinch handled by controls)
    activeId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    moved = false;
    held = false;
    clearHold();
    holdTimer = window.setTimeout(() => {
      if (!moved) {
        held = true;
        handlers.onHold(startX, startY);
      }
    }, HOLD_MS);
  };

  const onMove = (e: PointerEvent) => {
    if (e.pointerId !== activeId) return;
    if (Math.abs(e.clientX - startX) > MOVE_THRESHOLD || Math.abs(e.clientY - startY) > MOVE_THRESHOLD) {
      moved = true;
      clearHold();
    }
  };

  const onUp = (e: PointerEvent) => {
    if (e.pointerId !== activeId) return;
    clearHold();
    if (!moved && !held) handlers.onTap(e.clientX, e.clientY);
    activeId = null;
  };

  const onCancel = (e: PointerEvent) => {
    if (e.pointerId !== activeId) return;
    clearHold();
    activeId = null;
  };

  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onCancel);

  return () => {
    el.removeEventListener('pointerdown', onDown);
    el.removeEventListener('pointermove', onMove);
    el.removeEventListener('pointerup', onUp);
    el.removeEventListener('pointercancel', onCancel);
    clearHold();
  };
}
