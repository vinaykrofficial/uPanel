import { writable } from 'svelte/store';
import { resolveRoute } from './nav';

export type ThemeMode = 'light' | 'dark' | 'system';

const THEME_KEY = 'upanel-theme';
const REDACT_KEY = 'upanel-redact';

function initialTheme(): ThemeMode {
  if (typeof localStorage === 'undefined') return 'system';
  const v = localStorage.getItem(THEME_KEY);
  return v === 'light' || v === 'dark' || v === 'system' ? v : 'system';
}

export function applyTheme(mode: ThemeMode) {
  if (typeof document === 'undefined') return;
  try { localStorage.setItem(THEME_KEY, mode); } catch { /* ignore */ }
  const resolved = mode === 'system'
    ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    : mode;
  document.documentElement.dataset.theme = resolved;
}

export const theme = writable<ThemeMode>(initialTheme());
theme.subscribe(applyTheme);

export const redact = writable<boolean>(
  typeof localStorage !== 'undefined' && localStorage.getItem(REDACT_KEY) === '1'
);
redact.subscribe((v) => {
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('redact', v);
  }
  if (typeof localStorage !== 'undefined') {
    try { localStorage.setItem(REDACT_KEY, v ? '1' : '0'); } catch { /* ignore */ }
  }
});

export const session = writable<{ username: string | null }>({ username: null });
export const routerReachable = writable<boolean>(true);
export const httpWarnDismissed = writable<boolean>(false);
export const commandPaletteOpen = writable<boolean>(false);
export const drawerDeviceMac = writable<string | null>(null);

export const route = writable<string>('dashboard');
export const routeTab = writable<string>('overview');

function syncFromHash() {
  if (typeof location === 'undefined') return;
  const raw = location.hash.replace(/^#\/?/, '');
  if (!raw) return;
  const [segId, segTab] = raw.split('/');
  const resolved = resolveRoute(segId, segTab || '');
  route.set(resolved.id);
  routeTab.set(resolved.tab);
}

if (typeof window !== 'undefined') {
  syncFromHash();
  window.addEventListener('hashchange', syncFromHash);
}

export function go(id: string, tab = '') {
  const resolved = resolveRoute(id, tab);
  route.set(resolved.id);
  routeTab.set(resolved.tab);
  if (typeof location !== 'undefined') {
    const target = resolved.tab ? `#/${resolved.id}/${resolved.tab}` : `#/${resolved.id}`;
    if (location.hash !== target) location.hash = target;
  }
}
