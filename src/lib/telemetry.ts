import { get, writable } from 'svelte/store';
import { advanceMockCounters, getMockClients, MOCK_ENABLED, MOCK_ROOMS, type MockClient } from './mockUbus';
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

export interface TrafficSample {
  t: string;
  rx: number;
  tx: number;
  rxBps: number;
  txBps: number;
  lat: number | null;
}

export interface WanMeta {
  ifName: string;
  device: string;
  lanDevice: string;
  proto: string;
  ip: string;
  gateway: string;
  label: string;
  up: boolean;
  speed: string;
  rxBytes: number;
  txBytes: number;
  rxBps: number;
  txBps: number;
  latMs: number | null;
}

export interface IfaceRate {
  name: string;
  role: string;
  link: string;
  up: boolean;
  rxBps: number;
  txBps: number;
  rxBytes: number;
  txBytes: number;
}

export function bpsToMbpsNum(bps: number): number {
  const m = Math.max(0, bps) / 1e6;
  if (m >= 100) return Math.round(m);
  if (m >= 10) return Number(m.toFixed(1));
  return Number(m.toFixed(2));
}

function makeZeroSeries(): TrafficSample[] {
  const now = Date.now();
  return Array.from({ length: 30 }, (_, i) => {
    const d = new Date(now - (29 - i) * 1000);
    return {
      t: `${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`,
      rx: 0,
      tx: 0,
      rxBps: 0,
      txBps: 0,
      lat: null
    };
  });
}

function makeInitialMockSeries(): TrafficSample[] {
  const initialClients = getMockClients();
  const baseDown = initialClients.reduce((s, c) => s + (c.blocked ? 0 : c.downBps), 0);
  const baseUp = initialClients.reduce((s, c) => s + (c.blocked ? 0 : c.upBps), 0);
  const now = Date.now();
  return Array.from({ length: 30 }, (_, i) => {
    const rxBps = Math.max(0, Math.round(baseDown * (0.88 + 0.14 * Math.sin(i * 0.4))));
    const txBps = Math.max(0, Math.round(baseUp * (0.88 + 0.14 * Math.cos(i * 0.35))));
    const d = new Date(now - (29 - i) * 1000);
    return {
      t: `${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`,
      rx: bpsToMbpsNum(rxBps),
      tx: bpsToMbpsNum(txBps),
      rxBps,
      txBps,
      lat: Number((7.2 + Math.sin(i * 0.5) * 0.8).toFixed(1))
    };
  });
}

export const clientsStore = writable<MockClient[]>(MOCK_ENABLED ? getMockClients() : []);
export const trafficSeries = writable<TrafficSample[]>(
  MOCK_ENABLED ? makeInitialMockSeries() : makeZeroSeries()
);

export const wanMeta = writable<WanMeta>({
  ifName: 'wan',
  device: 'wan',
  lanDevice: 'br-lan',
  proto: MOCK_ENABLED ? 'dhcp' : '—',
  ip: MOCK_ENABLED ? '203.0.113.47' : '—',
  gateway: MOCK_ENABLED ? '203.0.113.1' : '—',
  label: MOCK_ENABLED ? 'Excitel' : 'WAN',
  up: MOCK_ENABLED,
  speed: MOCK_ENABLED ? '1000F' : '—',
  rxBytes: MOCK_ENABLED ? 392_100_000_000 : 0,
  txBytes: MOCK_ENABLED ? 61_400_000_000 : 0,
  rxBps: 0,
  txBps: 0,
  latMs: MOCK_ENABLED ? 7.3 : null
});

export const ifaceRates = writable<IfaceRate[]>([]);
export const roomsStore = writable(MOCK_ROOMS);

const BASE_RATES = new Map(
  (MOCK_ENABLED ? getMockClients() : []).map((c) => [c.mac, { down: c.downBps, up: c.upBps }])
);

const prevDevStats = new Map<string, { rx: number; tx: number; ts: number }>();

function roleForIface(name: string, wanDev: string, lanDev: string): string {
  if (name === wanDev || name === 'wan') return 'WAN Uplink';
  if (name === lanDev || name === 'br-lan') return 'LAN Bridge';
  if (name.startsWith('phy0') || name.startsWith('wlan0')) return '5 GHz Radio';
  if (name.startsWith('phy1') || name.startsWith('wlan1')) return '2.4 GHz Radio';
  if (name.startsWith('wg') || name.startsWith('tun') || name.startsWith('tailscale')) return 'VPN Tunnel';
  if (name.startsWith('lan')) return 'Switch Port';
  return 'Interface';
}

function formatLinkLabel(st: any): string {
  if (!st) return '—';
  const spd = st.speed ? String(st.speed) : '';
  if (spd === '2500F') return '2500 Mbps Full';
  if (spd === '1000F') return '1000 Mbps Full';
  if (spd === '100F') return '100 Mbps Full';
  if (spd === '10000F') return '10 Gbps Full';
  if (spd) return spd;
  return st.up ? 'Up' : 'Down';
}

async function detectWanMeta(): Promise<void> {
  try {
    const dump = await call<any>('network.interface', 'dump');
    const list: any[] = Array.isArray(dump?.interface) ? dump.interface : [];
    let wanPick: any = null;
    let wanMetric = Infinity;
    let lanIfc: any = null;

    for (const ifc of list) {
      if (ifc.interface === 'lan') lanIfc = ifc;
      const l3 = String(ifc.l3_device || ifc.device || '');
      const isTunnel = ifc.proto === 'wireguard' || /^wg|^tun|^tailscale/i.test(l3);
      if (ifc.up && !isTunnel && Array.isArray(ifc.route)) {
        const hasIpv4 = Array.isArray(ifc['ipv4-address']) && ifc['ipv4-address'].length > 0;
        for (const rt of ifc.route) {
          if (
            rt.target === '0.0.0.0' &&
            Number(rt.mask) === 0 &&
            rt.nexthop &&
            rt.nexthop !== '0.0.0.0' &&
            (!rt.table || Number(rt.table) === 0)
          ) {
            const metric = Number(rt.metric ?? ifc.metric ?? 0) + (hasIpv4 ? 0 : 1000) + (ifc.interface === 'wan6' ? 500 : 0);
            if (metric < wanMetric) {
              wanMetric = metric;
              wanPick = ifc;
            }
          }
        }
      }
    }

    if (!wanPick) {
      wanPick =
        list.find((ifc) => ifc.interface === 'wan' && ifc.up) ||
        list.find((ifc) => ifc.interface === 'wan6' && ifc.up) ||
        list.find((ifc) => ifc.interface === 'wan') ||
        list.find((ifc) => ifc.up && ifc.interface !== 'lan' && ifc.interface !== 'loopback');
    }

    const lanDevice = String(lanIfc?.l3_device || lanIfc?.device || 'br-lan');

    if (wanPick) {
      const device = String(wanPick.l3_device || wanPick.device || wanPick.interface || 'wan');
      const ifName = String(wanPick.interface || 'wan');
      const ipv4 = Array.isArray(wanPick['ipv4-address']) ? wanPick['ipv4-address'][0] : null;
      const ipv6 = Array.isArray(wanPick['ipv6-address']) ? wanPick['ipv6-address'][0] : null;
      const ip = String(ipv4?.address || ipv6?.address || '—');
      let gateway = '—';
      if (Array.isArray(wanPick.route)) {
        const defRt = wanPick.route.find(
          (r: any) => r.target === '0.0.0.0' && Number(r.mask) === 0 && r.nexthop && r.nexthop !== '0.0.0.0'
        );
        if (defRt?.nexthop) gateway = String(defRt.nexthop);
      }
      const proto = String(wanPick.proto || 'dhcp');
      const label = isMockMode() ? 'Excitel' : `WAN (${device})`;
      wanMeta.update((cur) => ({
        ...cur,
        ifName,
        device,
        lanDevice,
        proto,
        ip,
        gateway,
        label,
        up: wanPick.up !== false
      }));
    } else if (!isMockMode()) {
      wanMeta.update((cur) => ({
        ...cur,
        lanDevice,
        label: `WAN (${cur.device})`,
        up: false
      }));
    }
  } catch { /* keep previous wanMeta */ }
}

async function seedRealtimeFromLuci(wanDevice: string): Promise<void> {
  if (isMockMode()) return;
  try {
    const res = await call<any>('luci', 'getRealtimeStats', { mode: 'interface', device: wanDevice });
    const rows: any[] = Array.isArray(res?.result) ? res.result : Array.isArray(res) ? res : [];
    if (rows.length < 2) return;
    const pts: TrafficSample[] = [];
    for (let i = 1; i < rows.length; i++) {
      const [ts0, rx0, , tx0] = rows[i - 1];
      const [ts1, rx1, , tx1] = rows[i];
      const dt = Number(ts1) - Number(ts0);
      if (dt > 0 && rx1 >= rx0 && tx1 >= tx0) {
        const rxBps = Math.round(((Number(rx1) - Number(rx0)) * 8) / dt);
        const txBps = Math.round(((Number(tx1) - Number(tx0)) * 8) / dt);
        const d = new Date(Number(ts1) * 1000);
        pts.push({
          t: `${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`,
          rx: bpsToMbpsNum(rxBps),
          tx: bpsToMbpsNum(txBps),
          rxBps,
          txBps,
          lat: null
        });
      }
    }
    if (pts.length > 0) {
      trafficSeries.set(pts.slice(-30));
    }
  } catch { /* luci-bwc optional; 1s ubus polling works independently */ }
}

async function readSysfsStats(dev: string): Promise<{ rx_bytes: number; tx_bytes: number } | null> {
  if (!dev) return null;
  try {
    const [rxRes, txRes] = await Promise.all([
      call<any>('file', 'read', { path: `/sys/class/net/${dev}/statistics/rx_bytes` }),
      call<any>('file', 'read', { path: `/sys/class/net/${dev}/statistics/tx_bytes` })
    ]);
    const rx = Number(String(rxRes?.data ?? '').trim());
    const tx = Number(String(txRes?.data ?? '').trim());
    if (Number.isFinite(rx) && Number.isFinite(tx)) {
      return { rx_bytes: rx, tx_bytes: tx };
    }
  } catch { /* ignore */ }
  return null;
}

async function refreshRealClients(): Promise<void> {
  if (isMockMode()) return;
  try {
    const [hintsRes, leasesRes, wifiRes] = await Promise.all([
      call<any>('luci-rpc', 'getHostHints').catch(() => ({})),
      call<any>('luci-rpc', 'getDHCPLeases').catch(() => ({ dhcp_leases: [] })),
      call<any>('network.wireless', 'status').catch(() => ({}))
    ]);

    const hints: Record<string, any> = hintsRes || {};
    const leaseList: any[] = Array.isArray(leasesRes?.dhcp_leases) ? leasesRes.dhcp_leases : [];
    const leaseByMac = new Map<string, any>();
    for (const l of leaseList) {
      if (l?.macaddr) leaseByMac.set(String(l.macaddr).toLowerCase(), l);
    }

    const wifiAssoc = new Map<string, { band: '5' | '2.4'; ssid: string; sig?: number; noise?: number; linkRx?: number; linkTx?: number; rxBytes?: number; txBytes?: number }>();
    const apIfaces: { ifname: string; band: '5' | '2.4'; ssid: string }[] = [];
    for (const [, radio] of Object.entries<any>(wifiRes || {})) {
      const bandStr = String(radio?.config?.band || '').includes('2') ? '2.4' : '5';
      for (const iface of radio?.interfaces || []) {
        if (iface?.ifname) {
          apIfaces.push({
            ifname: String(iface.ifname),
            band: bandStr,
            ssid: String(iface.config?.ssid || 'Wi-Fi')
          });
        }
      }
    }

    await Promise.all(
      apIfaces.map(async (ap) => {
        try {
          const assoc = await call<any>('iwinfo', 'assoclist', { device: ap.ifname });
          for (const st of assoc?.results || []) {
            if (!st?.mac) continue;
            wifiAssoc.set(String(st.mac).toLowerCase(), {
              band: ap.band,
              ssid: ap.ssid,
              sig: typeof st.signal === 'number' ? st.signal : undefined,
              noise: typeof st.noise === 'number' ? st.noise : undefined,
              linkRx: typeof st.rx?.rate === 'number' ? Number((st.rx.rate / 1000).toFixed(1)) : undefined,
              linkTx: typeof st.tx?.rate === 'number' ? Number((st.tx.rate / 1000).toFixed(1)) : undefined
            });
          }
        } catch { /* ignore */ }
      })
    );

    const macs = new Set<string>([
      ...Object.keys(hints).map((m) => m.toLowerCase()),
      ...leaseByMac.keys(),
      ...wifiAssoc.keys()
    ]);

    const prevMap = new Map(get(clientsStore).map((c) => [c.mac.toLowerCase(), c]));
    const next: MockClient[] = [];
    for (const mac of macs) {
      const h = hints[mac.toUpperCase()] || hints[mac] || {};
      const lease = leaseByMac.get(mac);
      const wifi = wifiAssoc.get(mac);
      const ip = String(h.ipaddrs?.[0] || lease?.ipaddr || '').trim();
      if (!ip && !wifi) continue;
      const host = String(h.name || lease?.hostname || ip || mac);
      const prev = prevMap.get(mac);
      next.push({
        mac,
        ip: ip || '—',
        host,
        vendor: prev?.vendor || 'OpenWrt Client',
        kind: prev?.kind || (wifi ? 'phone' : 'pc'),
        wired: !wifi,
        port: !wifi ? 'br-lan' : undefined,
        band: wifi?.band,
        ssid: wifi?.ssid,
        sig: wifi?.sig,
        noise: wifi?.noise,
        linkRx: wifi?.linkRx,
        linkTx: wifi?.linkTx,
        rxBytes: prev?.rxBytes || 0,
        txBytes: prev?.txBytes || 0,
        downBps: 0,
        upBps: 0,
        retriesPct: 0,
        uptimeSec: 0,
        blocked: false,
        apps: [],
        doms: [],
        path: [host, wifi ? `${wifi.band} GHz · ${wifi.ssid}` : 'br-lan', 'Router']
      });
    }

    if (next.length > 0 || get(clientsStore).length === 0) {
      clientsStore.set(next);
    }
  } catch { /* ignore */ }
}

async function probeRealLatency(target: string): Promise<number | null> {
  if (isMockMode() || !target || target === '—') return null;
  try {
    const res = await call<any>(
      'file',
      'exec',
      { command: '/bin/ping', params: ['-c', '1', '-W', '1', target] },
      { timeoutMs: 2500, retries: 0 }
    );
    const out = String(res?.stdout || '');
    const m = out.match(/time[=<]\s*([\d.]+)\s*ms/i);
    if (m) return Number(Number(m[1]).toFixed(1));
  } catch { /* ignore */ }
  return null;
}

export function startTelemetryTicker() {
  let busy = false;
  let tickCount = 0;

  // Prime WAN discovery and historical samples cleanly
  void (async () => {
    await detectWanMeta();
    const cur = get(wanMeta);
    await seedRealtimeFromLuci(cur.device);
    if (!isMockMode()) await refreshRealClients();
    await sampleOnce();
  })();

  async function sampleOnce() {
    if (busy) return;
    busy = true;
    try {
      const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      tickCount++;

      if (isMockMode()) {
        // 1. Update simulated client throughput smoothly
        const t = Date.now() / 1000;
        let updatedClients: MockClient[] = [];
        clientsStore.update((list) => {
          updatedClients = list.map((c, idx) => {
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
              rxBytes: c.rxBytes + Math.round(downBps / 8),
              txBytes: c.txBytes + Math.round(upBps / 8)
            };
          });
          return updatedClients;
        });
        // 2. Advance virtual WAN & interface kernel counters so ubus network.device.status matches
        advanceMockCounters(1, updatedClients);
      } else {
        if (tickCount % 10 === 0) {
          await detectWanMeta();
        }
        if (tickCount % 15 === 0) {
          void refreshRealClients();
        }
      }

      const meta = get(wanMeta);
      const devStatus = await call<Record<string, any>>('network.device', 'status', {}, { timeoutMs: 4000, retries: 0 }).catch(() => ({} as Record<string, any>));

      // Ensure active WAN device (e.g. pppoe-wan or eth1) has stats even if not keyed under br-lan/wan in netifd map
      let wanDevObj = devStatus[meta.device] || devStatus[meta.ifName];
      if (!wanDevObj?.statistics && !isMockMode() && meta.device) {
        const single = await call<any>('network.device', 'status', { name: meta.device }, { timeoutMs: 3000, retries: 0 }).catch(() => null);
        if (single?.statistics) {
          wanDevObj = single;
          devStatus[meta.device] = single;
        } else {
          const sysStats = await readSysfsStats(meta.device);
          if (sysStats) {
            wanDevObj = { up: meta.up, speed: meta.speed, statistics: sysStats };
            devStatus[meta.device] = wanDevObj;
          }
        }
      }

      // Compute exact delta rxBps & txBps for every netdev reported by OpenWrt
      const nextIfaces: IfaceRate[] = [];
      let wanRxBps = meta.rxBps;
      let wanTxBps = meta.txBps;
      let wanRxBytes = meta.rxBytes;
      let wanTxBytes = meta.txBytes;
      let wanSpeed = meta.speed;
      let wanMeasured = false;

      for (const [ifName, st] of Object.entries<any>(devStatus || {})) {
        if (ifName === 'lo' || !st?.statistics) continue;
        const rx = Number(st.statistics.rx_bytes);
        const tx = Number(st.statistics.tx_bytes);
        if (!Number.isFinite(rx) || !Number.isFinite(tx)) continue;

        const prev = prevDevStats.get(ifName);
        let rxBps = 0;
        let txBps = 0;
        if (prev) {
          const dtSec = (nowMs - prev.ts) / 1000;
          if (dtSec > 0.15 && rx >= prev.rx && tx >= prev.tx) {
            rxBps = Math.round(((rx - prev.rx) * 8) / dtSec);
            txBps = Math.round(((tx - prev.tx) * 8) / dtSec);
          }
        }
        prevDevStats.set(ifName, { rx, tx, ts: nowMs });

        if (ifName === meta.device || ifName === meta.ifName) {
          wanRxBytes = rx;
          wanTxBytes = tx;
          if (st.speed) wanSpeed = String(st.speed);
          if (prev) {
            wanRxBps = rxBps;
            wanTxBps = txBps;
            wanMeasured = true;
          }
        }

        nextIfaces.push({
          name: ifName,
          role: roleForIface(ifName, meta.device, meta.lanDevice),
          link: formatLinkLabel(st),
          up: st.up !== false,
          rxBps,
          txBps,
          rxBytes: rx,
          txBytes: tx
        });
      }

      // Sort WAN first, LAN bridge second, then radios/VPNs/switch ports
      const prio = (name: string) =>
        name === meta.device || name === meta.ifName
          ? 0
          : name === meta.lanDevice || name === 'br-lan'
            ? 1
            : name.startsWith('phy') || name.startsWith('wlan')
              ? 2
              : name.startsWith('wg') || name.startsWith('tun')
                ? 3
                : 4;
      nextIfaces.sort((a, b) => prio(a.name) - prio(b.name) || a.name.localeCompare(b.name));
      if (nextIfaces.length > 0) {
        ifaceRates.set(nextIfaces);
      }

      // Latency update
      let lat = meta.latMs;
      if (isMockMode()) {
        lat = Number((7.0 + Math.abs(Math.sin(Date.now() / 3200)) * 1.6).toFixed(1));
      } else if (tickCount === 1 || tickCount % 15 === 0) {
        const pingTarget = meta.gateway && meta.gateway !== '—' ? meta.gateway : '1.1.1.1';
        void probeRealLatency(pingTarget).then((ms) => {
          if (ms != null) wanMeta.update((m) => ({ ...m, latMs: ms }));
        });
      }

      if (wanMeasured || wanRxBytes > 0 || wanTxBytes > 0) {
        wanMeta.update((m) => ({
          ...m,
          rxBytes: wanRxBytes,
          txBytes: wanTxBytes,
          rxBps: wanMeasured ? wanRxBps : m.rxBps,
          txBps: wanMeasured ? wanTxBps : m.txBps,
          speed: wanSpeed,
          latMs: lat
        }));
      }

      if (wanMeasured) {
        const d = new Date();
        const label = `${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
        trafficSeries.update((arr) => [
          ...arr.slice(1),
          {
            t: label,
            rx: bpsToMbpsNum(wanRxBps),
            tx: bpsToMbpsNum(wanTxBps),
            rxBps: wanRxBps,
            txBps: wanTxBps,
            lat
          }
        ]);
      }
    } finally {
      busy = false;
    }
  }

  return setInterval(sampleOnce, 1000);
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
