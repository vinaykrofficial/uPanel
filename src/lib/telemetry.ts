import { writable } from 'svelte/store';
import { getMockClients, MOCK_ROOMS, type MockClient } from './mockUbus';
import { call, isMockMode } from './ubus';

export interface GeoCountry {
  code: string;
  name: string;
  bytes: number;
  pct: number;
  flows: number;
  latMs: number;
}

export interface GeoOrg {
  org: string;
  asn: string;
  bytes: number;
  pct: number;
  category: string;
}

export interface OutageEvent {
  time: string;
  duration: string;
  cause: string;
  wanIp: string;
}

export interface ConntrackFlow {
  proto: string;
  srcIp: string;
  srcPort: number;
  dstIp: string;
  dstPort: number;
  host: string;
  app: string;
  bytes: number;
  state: string;
}

export const clientsStore = writable<MockClient[]>(getMockClients());
export const trafficSeries = writable<{ t: string; rx: number; tx: number; lat: number }[]>(
  Array.from({ length: 30 }, (_, i) => ({
    t: `${String(i).padStart(2, '0')}s`,
    rx: 42 + Math.round(Math.sin(i * 0.4) * 26 + (i % 5) * 6),
    tx: 11 + Math.round(Math.cos(i * 0.3) * 5 + (i % 3) * 2),
    lat: 7.2 + Number((Math.sin(i * 0.5) * 1.4).toFixed(1))
  }))
);

export const roomsStore = writable(MOCK_ROOMS);

const BASE_RATES = new Map(
  getMockClients().map((c) => [c.mac, { down: c.downBps, up: c.upBps }])
);

export function startTelemetryTicker() {
  return setInterval(() => {
    const t = Date.now() / 1000;
    clientsStore.update((list) =>
      list.map((c, idx) => {
        if (c.blocked) return { ...c, downBps: 0, upBps: 0 };
        const base = BASE_RATES.get(c.mac) || { down: 150000, up: 30000 };
        const factorDown = 0.86 + 0.28 * Math.sin(t * 0.7 + idx);
        const factorUp = 0.85 + 0.3 * Math.cos(t * 0.6 + idx * 1.3);
        const downBps = Math.max(1200, Math.round(base.down * factorDown));
        const upBps = Math.max(400, Math.round(base.up * factorUp));
        return {
          ...c,
          downBps,
          upBps,
          rxBytes: c.rxBytes + Math.round(downBps / 4),
          txBytes: c.txBytes + Math.round(upBps / 4)
        };
      })
    );
    trafficSeries.update((arr) => {
      const rx = 58 + Math.round(35 * Math.abs(Math.sin(t * 0.55)) + (Math.random() * 16));
      const tx = 14 + Math.round(9 * Math.abs(Math.cos(t * 0.45)) + (Math.random() * 5));
      const lat = Number((6.9 + Math.abs(Math.sin(t * 0.3)) * 2.4).toFixed(1));
      const d = new Date();
      const label = `${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
      return [...arr.slice(1), { t: label, rx, tx, lat }];
    });
  }, 2000);
}

export async function toggleClientBlock(mac: string) {
  clientsStore.update((list) =>
    list.map((c) => (c.mac.toLowerCase() === mac.toLowerCase() ? { ...c, blocked: !c.blocked } : c))
  );
  if (!isMockMode()) {
    try {
      await call('hostapd.phy0-ap0', 'del_client', { addr: mac, reason: 5, deauth: true });
    } catch { /* ignore */ }
  }
}

export function renameClient(mac: string, customName: string) {
  clientsStore.update((list) =>
    list.map((c) => (c.mac.toLowerCase() === mac.toLowerCase() ? { ...c, customName: customName.trim() || undefined } : c))
  );
}

export const GEO_COUNTRIES: GeoCountry[] = [
  { code: 'IN', name: 'India (Domestic)', bytes: 186_400_000_000, pct: 62.4, flows: 4120, latMs: 7.3 },
  { code: 'SG', name: 'Singapore', bytes: 48_200_000_000, pct: 16.1, flows: 910, latMs: 38.4 },
  { code: 'US', name: 'United States', bytes: 39_100_000_000, pct: 13.1, flows: 1240, latMs: 178.2 },
  { code: 'DE', name: 'Germany', bytes: 12_800_000_000, pct: 4.3, flows: 310, latMs: 134.6 },
  { code: 'GB', name: 'United Kingdom', bytes: 7_400_000_000, pct: 2.5, flows: 185, latMs: 141.0 },
  { code: 'JP', name: 'Japan', bytes: 4_900_000_000, pct: 1.6, flows: 96, latMs: 112.5 }
];

export const GEO_ORGS: GeoOrg[] = [
  { org: 'Google / YouTube Cache', asn: 'AS15169', bytes: 98_400_000_000, pct: 32.9, category: 'Video & Cloud' },
  { org: 'Valve / Steam CDN', asn: 'AS32590', bytes: 64_200_000_000, pct: 21.5, category: 'Gaming' },
  { org: 'Cloudflare Edge', asn: 'AS13335', bytes: 44_600_000_000, pct: 14.9, category: 'CDN & DNS' },
  { org: 'Amazon AWS', asn: 'AS16509', bytes: 36_100_000_000, pct: 12.1, category: 'Cloud' },
  { org: 'Meta Platforms', asn: 'AS32934', bytes: 29_800_000_000, pct: 10.0, category: 'Social & Messaging' },
  { org: 'GitHub / Microsoft', asn: 'AS8075', bytes: 25_700_000_000, pct: 8.6, category: 'Dev & Productivity' }
];

export const OUTAGES_30D: OutageEvent[] = [
  { time: '2026-12-06 03:14:22', duration: '1m 48s', cause: 'PPP/DHCP lease renew timeout (ISP maintenance)', wanIp: '203.0.113.47' },
  { time: '2026-11-29 14:02:11', duration: '34s', cause: 'ONT optical LOS momentary flap', wanIp: '203.0.113.47' },
  { time: '2026-11-18 02:40:05', duration: '4m 12s', cause: 'Upstream BRAS gateway unreachable', wanIp: '203.0.113.19' }
];

export const LIVE_FLOWS: ConntrackFlow[] = [
  { proto: 'TCP', srcIp: '192.168.2.217', srcPort: 54120, dstIp: '140.82.121.4', dstPort: 443, host: 'RYZEN-Workstation', app: 'GitHub', bytes: 14_820_100, state: 'ESTABLISHED' },
  { proto: 'UDP', srcIp: '192.168.2.124', srcPort: 49201, dstIp: '142.250.193.78', dstPort: 443, host: 'Galaxy-S23', app: 'YouTube (QUIC)', bytes: 42_190_000, state: 'ASSURED' },
  { proto: 'TCP', srcIp: '192.168.2.105', srcPort: 60412, dstIp: '160.79.104.10', dstPort: 443, host: 'MacBook-Pro-M3', app: 'Claude API', bytes: 6_410_200, state: 'ESTABLISHED' },
  { proto: 'TCP', srcIp: '192.168.2.108', srcPort: 38112, dstIp: '23.246.12.44', dstPort: 443, host: 'Living-Room-TCL-TV', app: 'Netflix', bytes: 118_400_000, state: 'ESTABLISHED' },
  { proto: 'UDP', srcIp: '192.168.2.217', srcPort: 51002, dstIp: '162.159.130.232', dstPort: 50004, host: 'RYZEN-Workstation', app: 'Discord Voice', bytes: 9_120_400, state: 'ASSURED' },
  { proto: 'UDP', srcIp: '192.168.2.133', srcPort: 41641, dstIp: '199.38.181.20', dstPort: 41641, host: 'TrueNAS-Home', app: 'Tailscale DERP', bytes: 28_400_000, state: 'ASSURED' },
  { proto: 'TCP', srcIp: '192.168.2.119', srcPort: 40192, dstIp: '13.235.109.22', dstPort: 8883, host: 'Hallway-Smart-Plug', app: 'Tuya MQTT', bytes: 124_000, state: 'ESTABLISHED' }
];
