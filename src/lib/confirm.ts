import { get, writable } from 'svelte/store';
import {
  getPendingRollback,
  setPendingRollback,
  uciApply,
  uciConfirm,
  uciRollback,
  UbusError
} from './ubus';
import { refreshChanges } from './unsaved';
import { toast } from './toast';

export interface RollbackState {
  active: boolean;
  label: string;
  secondsLeft: number;
  totalSeconds: number;
  deadlineMs: number;
  status: 'counting' | 'confirming' | 'confirmed' | 'reverted' | 'error';
  errorText?: string;
}

/**
 * OpenWrt's rpcd timer runs this many seconds longer than the UI countdown
 * so the browser always decides to Keep or Revert before the router auto-reverts.
 */
const ROUTER_TIMER_BUFFER_SEC = 20;

export const rollbackState = writable<RollbackState | null>(null);

let timer: ReturnType<typeof setInterval> | undefined;

function clearTimer() {
  if (timer) {
    clearInterval(timer);
    timer = undefined;
  }
}

function secondsRemaining(deadlineMs: number): number {
  return Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000));
}

function startCountdown(deadlineMs: number) {
  clearTimer();
  timer = setInterval(async () => {
    const current = get(rollbackState);
    if (!current || current.status !== 'counting') {
      if (current?.status !== 'confirming') clearTimer();
      return;
    }
    const left = secondsRemaining(deadlineMs);
    if (left <= 0) {
      clearTimer();
      setPendingRollback(null);
      rollbackState.set({ ...current, secondsLeft: 0, status: 'reverted' });
      await refreshChanges();
      toast('Changes rolled back automatically to prevent router lockout.', 'warn', 6000);
    } else if (left !== current.secondsLeft) {
      rollbackState.set({ ...current, secondsLeft: left });
    }
  }, 500);
}

/** Rehydrate an active rollback window after a tab reload (Flux pending-rollback guard). */
export function resumePendingRollback(): void {
  const pending = getPendingRollback();
  if (!pending) return;
  const left = secondsRemaining(pending.deadlineMs);
  if (left <= 0) {
    setPendingRollback(null);
    return;
  }
  rollbackState.set({
    active: true,
    label: pending.label,
    secondsLeft: left,
    totalSeconds: pending.totalSeconds,
    deadlineMs: pending.deadlineMs,
    status: 'counting'
  });
  startCountdown(pending.deadlineMs);
}

export async function applyWithRollback(label: string, timeoutSec = 90): Promise<boolean> {
  const existing = getPendingRollback();
  if (existing && secondsRemaining(existing.deadlineMs) > 0) {
    toast('A rollback confirmation is already open. Keep or roll back that change first.', 'warn', 6000);
    resumePendingRollback();
    return false;
  }

  clearTimer();
  const routerTimeoutSec = timeoutSec + ROUTER_TIMER_BUFFER_SEC;
  try {
    await uciApply(routerTimeoutSec, true);
    const deadlineMs = Date.now() + timeoutSec * 1000;
    setPendingRollback({ label, deadlineMs, totalSeconds: timeoutSec });
    rollbackState.set({
      active: true,
      label,
      secondsLeft: timeoutSec,
      totalSeconds: timeoutSec,
      deadlineMs,
      status: 'counting'
    });
    startCountdown(deadlineMs);
    return true;
  } catch (err: any) {
    const msg = String(err?.message || err);
    if (err?.name === 'AbortError' || /timeout/i.test(msg)) {
      toast(
        `Apply timed out: it is unclear whether changes applied. If they did, the router will undo them automatically after ${routerTimeoutSec}s.`,
        'warn',
        9000
      );
    } else {
      toast(`Apply failed: ${msg}`, 'crit', 6000);
    }
    return false;
  }
}

export async function confirmApply(): Promise<void> {
  const cur = get(rollbackState);
  if (!cur) return;
  // Lock countdown while confirmation is in flight so a slow reply cannot trigger a local revert
  clearTimer();
  rollbackState.set({ ...cur, status: 'confirming' });
  try {
    await uciConfirm();
    setPendingRollback(null);
    await refreshChanges();
    rollbackState.set({ ...cur, status: 'confirmed' });
    toast('Configuration confirmed and persisted.', 'good');
    setTimeout(() => rollbackState.set(null), 1600);
  } catch (err: any) {
    // OpenWrt rpcd returns NO_DATA (5) or NOT_FOUND (4) when the rollback window already expired
    if (err instanceof UbusError && (err.code === 4 || err.code === 5)) {
      setPendingRollback(null);
      await refreshChanges();
      rollbackState.set({ ...cur, status: 'reverted' });
      toast('The router already rolled back these changes before confirmation arrived.', 'warn', 6500);
      setTimeout(() => rollbackState.set(null), 2200);
      return;
    }
    rollbackState.set({
      ...cur,
      secondsLeft: secondsRemaining(cur.deadlineMs),
      status: 'error',
      errorText: String(err?.message || err)
    });
  }
}

export async function manualRollback(): Promise<void> {
  clearTimer();
  const cur = get(rollbackState);
  try {
    await uciRollback();
    setPendingRollback(null);
    await refreshChanges();
    if (cur) rollbackState.set({ ...cur, status: 'reverted' });
    toast('Configuration reverted to previous safe state.', 'warn');
    setTimeout(() => rollbackState.set(null), 1800);
  } catch (err: any) {
    if (err instanceof UbusError && (err.code === 4 || err.code === 5)) {
      setPendingRollback(null);
      await refreshChanges();
      if (cur) rollbackState.set({ ...cur, status: 'reverted' });
      toast('Changes had already been rolled back on the router.', 'warn');
      setTimeout(() => rollbackState.set(null), 1800);
      return;
    }
    toast(`Rollback failed: ${err?.message || err}`, 'crit');
  }
}
