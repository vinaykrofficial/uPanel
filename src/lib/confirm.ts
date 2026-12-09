import { get, writable } from 'svelte/store';
import { uciApply, uciConfirm, uciRollback } from './ubus';
import { refreshChanges } from './unsaved';
import { toast } from './toast';

export interface RollbackState {
  active: boolean;
  label: string;
  secondsLeft: number;
  totalSeconds: number;
  status: 'counting' | 'confirming' | 'confirmed' | 'reverted' | 'error';
  errorText?: string;
}

export const rollbackState = writable<RollbackState | null>(null);

let timer: ReturnType<typeof setInterval> | undefined;

function clearTimer() {
  if (timer) {
    clearInterval(timer);
    timer = undefined;
  }
}

export async function applyWithRollback(label: string, timeoutSec = 90): Promise<boolean> {
  clearTimer();
  try {
    await uciApply(timeoutSec, true);
    rollbackState.set({
      active: true,
      label,
      secondsLeft: timeoutSec,
      totalSeconds: timeoutSec,
      status: 'counting'
    });
    timer = setInterval(async () => {
      const current = get(rollbackState);
      if (!current || current.status !== 'counting') {
        clearTimer();
        return;
      }
      if (current.secondsLeft <= 1) {
        clearTimer();
        rollbackState.set({ ...current, secondsLeft: 0, status: 'reverted' });
        await refreshChanges();
        toast('Changes rolled back automatically to prevent router lockout.', 'warn', 6000);
      } else {
        rollbackState.set({ ...current, secondsLeft: current.secondsLeft - 1 });
      }
    }, 1000);
    return true;
  } catch (err: any) {
    toast(`Apply failed: ${err?.message || err}`, 'crit', 5000);
    return false;
  }
}

export async function confirmApply(): Promise<void> {
  clearTimer();
  const cur = get(rollbackState);
  if (!cur) return;
  rollbackState.set({ ...cur, status: 'confirming' });
  try {
    await uciConfirm();
    await refreshChanges();
    rollbackState.set({ ...cur, status: 'confirmed' });
    toast('Configuration confirmed and persisted.', 'good');
    setTimeout(() => rollbackState.set(null), 1600);
  } catch (err: any) {
    rollbackState.set({ ...cur, status: 'error', errorText: String(err?.message || err) });
  }
}

export async function manualRollback(): Promise<void> {
  clearTimer();
  const cur = get(rollbackState);
  try {
    await uciRollback();
    await refreshChanges();
    if (cur) rollbackState.set({ ...cur, status: 'reverted' });
    toast('Configuration reverted to previous safe state.', 'warn');
    setTimeout(() => rollbackState.set(null), 1800);
  } catch (err: any) {
    toast(`Rollback failed: ${err?.message || err}`, 'crit');
  }
}
