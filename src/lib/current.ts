import { create } from 'zustand';

/** The item currently on screen (review card / detail page), so a quick sticky note can attach to it. */
export const useCurrentItem = create<{ itemId?: string; label?: string; setItem: (id?: string, label?: string) => void }>((set) => ({
  setItem: (itemId, label) => set({ itemId, label }),
}));

export const useUi = create<{ noteOpen: boolean; searchOpen: boolean; setNote: (b: boolean) => void; setSearch: (b: boolean) => void }>((set) => ({
  noteOpen: false,
  searchOpen: false,
  setNote: (noteOpen) => set({ noteOpen }),
  setSearch: (searchOpen) => set({ searchOpen }),
}));

/** True when the keyboard event comes from a text field (so global shortcuts should be ignored). */
export function isTyping(e: KeyboardEvent): boolean {
  const t = e.target as HTMLElement | null;
  if (!t) return false;
  if ((t.tagName === 'INPUT' || t.tagName === 'TEXTAREA') && ((t as HTMLInputElement).readOnly || (t as HTMLInputElement).disabled)) return false;
  return t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable;
}
