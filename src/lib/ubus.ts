import { mockCall, MOCK_ENABLED } from './mockUbus';
import { routerReachable, session } from './stores';

const NULL_SESSION = '00000000000000000000000000000000';
const SESSION_KEY = 'upanel-ubus-sid';
const USER_KEY = 'upanel-ubus-user';
const DEMO_OUT_KEY = 'upanel-demo-logged-out';
const PENDING_ROLLBACK_KEY = 'upanel-pending-rollback';

let sid: string | null = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(SESSION_KEY) : null;
let rpcId = 1;
let sessionProbeInFlight: Promise<boolean> | null = null;

export interface PendingRollbackMeta {
  label: string;
  deadlineMs: number;
  totalSeconds: number;
}

export function getPendingRollback(): PendingRollbackMeta | null {
  if (typeof sessionStorage === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(PENDING_ROLLBACK_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingRollbackMeta;
    if (!parsed || typeof parsed.deadlineMs !== 'number' || parsed.deadlineMs <= Date.now()) {
      sessionStorage.removeItem(PENDING_ROLLBACK_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function setPendingRollback(meta: PendingRollbackMeta | null): void {
  if (typeof sessionStorage === 'undefined') return;
  try {
    if (meta) sessionStorage.setItem(PENDING_ROLLBACK_KEY, JSON.stringify(meta));
    else sessionStorage.removeItem(PENDING_ROLLBACK_KEY);
  } catch { /* ignore storage errors */ }
}

/**
 * Probe the active session once across concurrent failing requests so a burst
 * of in-flight calls cannot clear the session multiple times or race on logout.
 */
async function probeSessionAlive(): Promise<boolean> {
  if (MOCK_ENABLED) return Boolean(sid && sid !== NULL_SESSION);
  if (!sid || sid === NULL_SESSION) return false;
  if (sessionProbeInFlight) return sessionProbeInFlight;
  sessionProbeInFlight = (async () => {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 3500);
      const res = await fetch('/ubus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ctrl.signal,
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: rpcId++,
          method: 'call',
          params: [getSessionId(), 'session', 'get', {}]
        })
      });
      clearTimeout(timer);
      if (!res.ok) return true; // inconclusive HTTP error, keep session
      const ct = res.headers.get('content-type') || '';
      if (ct.includes('text/html')) return true; // captive portal, not expiry
      const data = await res.json();
      const arr = data?.result;
      if (Array.isArray(arr) && Number(arr[0]) === 6) return false;
      return true;
    } catch {
      return true; // network hiccup, do not treat as logout
    } finally {
      sessionProbeInFlight = null;
    }
  })();
  return sessionProbeInFlight;
}

export interface UbusOptions {
  timeoutMs?: number;
  retries?: number;
}

export class UbusError extends Error {
  code: number;
  constructor(code: number, message: string) {
    super(message);
    this.code = code;
  }
}

const UBUS_STATUS: Record<number, string> = {
  1: 'Invalid command',
  2: 'Invalid argument',
  3: 'Method not found',
  4: 'Not found',
  5: 'No data',
  6: 'Permission denied',
  7: 'Timeout',
  8: 'Not supported',
  9: 'Unknown error',
  10: 'Connection failed'
};

export function isMockMode(): boolean {
  return MOCK_ENABLED;
}

export function getSessionId(): string {
  return sid || NULL_SESSION;
}

export function setSession(newSid: string | null, username: string | null) {
  sid = newSid;
  if (typeof sessionStorage !== 'undefined') {
    if (newSid && username) {
      sessionStorage.setItem(SESSION_KEY, newSid);
      sessionStorage.setItem(USER_KEY, username);
    } else {
      sessionStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(USER_KEY);
    }
  }
  session.set({ username });
}

export async function call<T = any>(
  object: string,
  method: string,
  params: Record<string, unknown> = {},
  opts: UbusOptions = {}
): Promise<T> {
  if (MOCK_ENABLED) {
    return mockCall(object, method, params) as T;
  }

  const timeoutMs = opts.timeoutMs ?? 8000;
  const maxAttempts = 1 + (opts.retries ?? 1);
  let lastErr: unknown;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch('/ubus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ctrl.signal,
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: rpcId++,
          method: object === '__list__' ? 'list' : 'call',
          params:
            object === '__list__'
              ? [getSessionId(), '*']
              : [getSessionId(), object, method, params]
        })
      });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const ct = res.headers.get('content-type') || '';
      if (ct.includes('text/html')) {
        throw new UbusError(10, 'Unexpected HTML response (captive portal or proxy intercepted /ubus)');
      }
      routerReachable.set(true);
      const data = await res.json();
      if (data.error) {
        throw new UbusError(data.error.code ?? -1, data.error.message || 'RPC error');
      }
      if (object === '__list__') return data.result as T;
      const arr = data.result;
      if (!Array.isArray(arr) || arr.length === 0) throw new UbusError(9, 'Malformed ubus response');
      const code = Number(arr[0]);
      if (code !== 0) {
        if (code === 6 && object !== 'session') {
          const alive = await probeSessionAlive();
          if (!alive) setSession(null, null);
        }
        throw new UbusError(code, UBUS_STATUS[code] || `ubus status ${code}`);
      }
      return (arr[1] ?? {}) as T;
    } catch (err) {
      clearTimeout(timer);
      lastErr = err;
      if (err instanceof UbusError && err.code === 6) throw err;
    }
  }
  routerReachable.set(false);
  throw lastErr;
}

export async function listObjects(): Promise<Record<string, Record<string, unknown>>> {
  return call('__list__', '*', {});
}

export async function login(username: string, password: string): Promise<string> {
  sid = NULL_SESSION;
  if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(DEMO_OUT_KEY);
  const res = await call<any>('session', 'login', { username, password, timeout: 3600 }, { retries: 0 });
  if (!res?.ubus_rpc_session) throw new UbusError(6, 'Authentication failed');
  const uname = String(res.data?.username || username);
  setSession(res.ubus_rpc_session, uname);
  return uname;
}

export async function logout(): Promise<void> {
  if (MOCK_ENABLED && typeof sessionStorage !== 'undefined') {
    sessionStorage.setItem(DEMO_OUT_KEY, '1');
  }
  try {
    if (sid && sid !== NULL_SESSION) {
      await call('session', 'destroy', {}, { retries: 0 });
    }
  } catch { /* ignore */ }
  setPendingRollback(null);
  setSession(null, null);
}

export async function restoreSession(): Promise<string | null> {
  if (MOCK_ENABLED) {
    if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem(DEMO_OUT_KEY) === '1') {
      return null;
    }
    const saved = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(USER_KEY) : null;
    if (saved) {
      sid = 'mocksession0000000000000000000000';
      return saved;
    }
    // Auto-sign-in for live GitHub Pages interactive demo so users land directly on the dashboard
    setSession('mocksession0000000000000000000000', 'root');
    return 'root';
  }
  if (!sid) return null;
  try {
    const res = await call<any>('session', 'get', {}, { timeoutMs: 3500, retries: 0 });
    return String(res?.values?.username || (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(USER_KEY) : null) || 'root');
  } catch {
    setSession(null, null);
    return null;
  }
}

/* ---------- UCI Helpers ---------- */
export async function uciGet(config: string, section?: string): Promise<Record<string, any>> {
  const params: Record<string, unknown> = { config };
  if (section) params.section = section;
  const res = await call<any>('uci', 'get', params);
  return res?.values ?? {};
}

export async function uciSet(config: string, section: string, values: Record<string, unknown>): Promise<void> {
  await call('uci', 'set', { config, section, values });
}

export async function uciAdd(config: string, type: string, name?: string, values?: Record<string, unknown>): Promise<string> {
  const params: Record<string, unknown> = { config, type };
  if (name) params.name = name;
  if (values) params.values = values;
  const res = await call<any>('uci', 'add', params);
  return String(res?.section || name || '');
}

export async function uciDelete(config: string, section: string, option?: string): Promise<void> {
  const params: Record<string, unknown> = { config, section };
  if (option) params.option = option;
  try {
    await call('uci', 'delete', params);
  } catch (err) {
    // OpenWrt rpcd returns UBUS_STATUS_NOT_FOUND (4) when deleting an option that is already absent.
    if (err instanceof UbusError && err.code === 4 && option) return;
    throw err;
  }
}

export async function uciChanges(): Promise<Record<string, any[][]>> {
  const res = await call<any>('uci', 'changes', {});
  return res?.changes ?? {};
}

export async function uciRevert(config?: string): Promise<void> {
  await call('uci', 'revert', config ? { config } : {});
}

export async function uciCommit(config: string): Promise<void> {
  if (getPendingRollback()) {
    throw new UbusError(
      1,
      'A rollback confirmation is currently open. Keep or roll back that change before committing.'
    );
  }
  await call('uci', 'commit', { config });
}

export async function uciApply(timeout = 90, rollback = true): Promise<void> {
  await call('uci', 'apply', { rollback, timeout }, { timeoutMs: 12000, retries: 0 });
}

export async function uciConfirm(): Promise<void> {
  await call('uci', 'confirm', {}, { timeoutMs: 5000, retries: 1 });
}

export async function uciRollback(): Promise<void> {
  await call('uci', 'rollback', {}, { timeoutMs: 8000, retries: 0 });
}
