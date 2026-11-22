import { useEffect, useRef } from 'react';
import { isTyping } from './current';

export type Hotkeys = Record<string, (() => void) | false | null | undefined>;

/**
 * Keyboard shortcuts for one screen. Keys are KeyboardEvent.key values ('1', 'Enter', 'Escape', 'Backspace',
 * 'ArrowRight', ' ' for Space); letters match either case. A falsy entry means "not right now".
 * Ignored while typing in a text field and when Ctrl / ⌘ / Alt is held. Enter or Space on a button you
 * reached with Tab presses that button instead, so mouse, Tab and shortcuts all work side by side.
 */
export function useHotkeys(keys: Hotkeys, enabled = true) {
  const ref = useRef(keys);
  ref.current = keys;
  useEffect(() => {
    if (!enabled) return;
    const on = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || isTyping(e)) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const f = ref.current[k];
      if (!f) return;
      if ((k === 'Enter' || k === ' ') && tabbedTo(e.target)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      f();
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [enabled]);
}

// Which controls were reached with Tab. (:focus-visible can't tell: browsers switch it on for a clicked
// button as soon as any key is pressed, so Enter after a click would press that button again.)
const CONTROL = 'button, a, [role=button], summary';
const tabbed = new WeakSet<Element>();
let lastTab = 0;
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (e) => { if (e.key === 'Tab') lastTab = Date.now(); }, true);
  window.addEventListener('focusin', (e) => {
    const el = (e.target as Element | null)?.closest?.(CONTROL);
    if (el && Date.now() - lastTab < 400) tabbed.add(el);
  }, true);
  window.addEventListener('pointerdown', (e) => { const el = (e.target as Element | null)?.closest?.(CONTROL); if (el) tabbed.delete(el); }, true);
}

/** True for a button or link the user moved to with Tab (Enter / Space should press it), not one clicked or tapped. */
export function tabbedTo(t: EventTarget | null): boolean {
  const el = (t as Element | null)?.closest?.(CONTROL);
  return !!el && tabbed.has(el) && !(el as HTMLButtonElement).disabled;
}

/** After an answer is chosen, let go of the focused option so Enter moves on instead of pressing it again. */
export function releaseFocus() {
  const el = document.activeElement as HTMLElement | null;
  if (el && el !== document.body && el.closest(CONTROL)) el.blur();
}
