import { writable } from 'svelte/store';
import { uciChanges, uciRevert } from './ubus';

export interface StagedChange {
  config: string;
  op: string;
  section: string;
  option?: string;
  value?: unknown;
}

export const stagedList = writable<StagedChange[]>([]);
export const dirtyTabs = writable<Set<string>>(new Set());

export async function refreshChanges(): Promise<StagedChange[]> {
  try {
    const raw = await uciChanges();
    const list: StagedChange[] = [];
    for (const [cfg, entries] of Object.entries(raw || {})) {
      if (!Array.isArray(entries)) continue;
      for (const e of entries) {
        if (!Array.isArray(e)) continue;
        list.push({
          config: cfg,
          op: String(e[0] ?? 'set'),
          section: String(e[1] ?? ''),
          option: e[2] != null ? String(e[2]) : undefined,
          value: e[3]
        });
      }
    }
    stagedList.set(list);
    return list;
  } catch {
    return [];
  }
}

export async function revertAllChanges(): Promise<void> {
  const configs = new Set<string>();
  let current: StagedChange[] = [];
  stagedList.subscribe((v) => (current = v))();
  current.forEach((c) => configs.add(c.config));
  if (configs.size === 0) {
    await uciRevert();
  } else {
    for (const cfg of configs) {
      await uciRevert(cfg);
    }
  }
  await refreshChanges();
}

export function markDirty(key: string, isDirty: boolean) {
  dirtyTabs.update((s) => {
    const next = new Set(s);
    if (isDirty) next.add(key);
    else next.delete(key);
    return next;
  });
}

export function hasUnsavedChanges(): boolean {
  let has = false;
  stagedList.subscribe((l) => { if (l.length > 0) has = true; })();
  dirtyTabs.subscribe((s) => { if (s.size > 0) has = true; })();
  return has;
}
