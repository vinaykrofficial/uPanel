import { writable } from 'svelte/store';

export interface ToastItem {
  id: number;
  kind: 'info' | 'good' | 'warn' | 'crit';
  text: string;
}

let seq = 1;
export const toasts = writable<ToastItem[]>([]);

export function toast(text: string, kind: ToastItem['kind'] = 'info', ms = 3600) {
  const id = seq++;
  toasts.update((list) => [...list.slice(-4), { id, kind, text }]);
  if (ms > 0) {
    setTimeout(() => {
      toasts.update((list) => list.filter((t) => t.id !== id));
    }, ms);
  }
}

export function dismissToast(id: number) {
  toasts.update((list) => list.filter((t) => t.id !== id));
}
