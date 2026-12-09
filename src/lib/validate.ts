// OpenWrt & UCI input validation helpers.

export function isValidIPv4(ip: string): boolean {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(ip.trim());
  if (!m) return false;
  return m.slice(1).every((oct) => {
    const n = Number(oct);
    return n >= 0 && n <= 255 && String(n) === oct;
  });
}

export function isValidCIDR(cidr: string): boolean {
  const [ip, prefix] = cidr.trim().split('/');
  if (!ip || prefix === undefined) return false;
  const p = Number(prefix);
  return isValidIPv4(ip) && Number.isInteger(p) && p >= 0 && p <= 32;
}

export function isValidMac(mac: string): boolean {
  return /^([0-9a-fA-F]{2}:){5}[0-9a-fA-F]{2}$/.test(mac.trim());
}

export function isValidHostname(host: string): boolean {
  const h = host.trim();
  return h.length >= 1 && h.length <= 63 && /^[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?$/.test(h);
}

export function isValidUciName(name: string): boolean {
  return /^[a-z0-9_]{1,32}$/.test(name);
}

export function isValidIfName(name: string): boolean {
  return /^[a-zA-Z0-9_.-]{1,15}$/.test(name);
}

export function isValidVlanId(id: number | string): boolean {
  const n = Number(id);
  return Number.isInteger(n) && n >= 1 && n <= 4094;
}

export function isValidSsid(ssid: string): boolean {
  const bytes = new TextEncoder().encode(ssid).length;
  return bytes >= 1 && bytes <= 32;
}

export function isValidWpaKey(key: string): boolean {
  if (/^[0-9a-fA-F]{64}$/.test(key)) return true;
  if (key.length < 8 || key.length > 63) return false;
  for (let i = 0; i < key.length; i++) {
    const c = key.charCodeAt(i);
    if (c < 0x20 || c > 0x7e) return false;
  }
  return true;
}

export function isValidPortOrRange(val: string): boolean {
  const v = val.trim();
  if (!v) return false;
  return v.split(/[\s,]+/).every((tok) => {
    const m = /^(\d{1,5})(?:[-:](\d{1,5}))?$/.exec(tok);
    if (!m) return false;
    const a = Number(m[1]);
    const b = m[2] ? Number(m[2]) : a;
    return a >= 1 && a <= 65535 && b >= a && b <= 65535;
  });
}

export function ipToInt(ip: string): number {
  return ip.split('.').reduce((acc, o) => ((acc << 8) | Number(o)) >>> 0, 0);
}

export function subnetsOverlap(ipA: string, maskA: number, ipB: string, maskB: number): boolean {
  if (!isValidIPv4(ipA) || !isValidIPv4(ipB)) return false;
  const minMask = Math.min(maskA, maskB);
  if (minMask <= 0) return true;
  const shift = 32 - minMask;
  return (ipToInt(ipA) >>> shift) === (ipToInt(ipB) >>> shift);
}

export function formatBytes(b: number): string {
  if (!Number.isFinite(b) || b < 0) return '0 B';
  if (b >= 1e12) return `${(b / 1e12).toFixed(2)} TB`;
  if (b >= 1e9) return `${(b / 1e9).toFixed(2)} GB`;
  if (b >= 1e6) return `${(b / 1e6).toFixed(1)} MB`;
  if (b >= 1e3) return `${Math.round(b / 1e3)} KB`;
  return `${Math.round(b)} B`;
}

export function formatMbps(bps: number): string {
  const m = bps / 1e6;
  if (m >= 100) return `${m.toFixed(0)} Mbps`;
  if (m >= 10) return `${m.toFixed(1)} Mbps`;
  if (m >= 0.05) return `${m.toFixed(2)} Mbps`;
  return bps > 0 ? `${Math.round(bps / 1e3)} Kbps` : '0 Mbps';
}

export function formatDuration(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
  return `${m}m ${String(s % 60).padStart(2, '0')}s`;
}
