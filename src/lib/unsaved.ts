import { get, writable } from 'svelte/store';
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
/** Non-null when the most recent `uci changes` check failed (never masquerade as "nothing pending"). */
export const changesError = writable<string | null>(null);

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
    changesError.set(null);
    stagedList.set(list);
    return list;
  } catch (err: any) {
    changesError.set(String(err?.message || 'Could not check pending UCI changes'));
    return get(stagedList);
  }
}

export async function revertAllChanges(onlyConfigs?: string[]): Promise<void> {
  const configs = new Set<string>(onlyConfigs ?? []);
  if (configs.size === 0) {
    get(stagedList).forEach((c) => configs.add(c.config));
  }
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
  return get(stagedList).length > 0 || get(dirtyTabs).size > 0;
}
