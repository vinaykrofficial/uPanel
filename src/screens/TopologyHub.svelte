<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { clientsStore, wanMeta, type WanMeta } from '../lib/telemetry';
  import type { MockClient } from '../lib/mockUbus';
  import { drawerDeviceMac, go } from '../lib/stores';
  import { call } from '../lib/ubus';
  import { formatBytes } from '../lib/validate';
  import LuciMap from '../components/LuciMap.svelte';

  export let tab: string;

  let devStatus: Record<string, any> = {};
  let topoBox: HTMLDivElement | null = null;
  let boxWidth = 980;
  let ro: ResizeObserver | null = null;
  const startTime = typeof performance !== 'undefined' ? performance.now() : 0;

  let rafId = 0;

  onMount(async () => {
    try {
      devStatus = await call('network.device', 'status');
    } catch { /* ignore */ }
    if (topoBox && typeof ResizeObserver !== 'undefined') {
      const update = () => {
        if (!topoBox) return;
        const w = Math.max(260, Math.floor(topoBox.clientWidth - 40));
        if (Math.abs(w - boxWidth) > 2) boxWidth = w;
      };
      update();
      ro = new ResizeObserver(() => {
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(update);
      });
      ro.observe(topoBox);
    }
  });

  onDestroy(() => {
    cancelAnimationFrame(rafId);
    ro?.disconnect();
  });

  const ports = [
    { id: 'wan', label: 'WAN (1GbE)', role: 'wan', vlan: 'Untagged', link: '1000F' },
    { id: 'lan1', label: 'LAN 1 (1GbE)', role: 'lan', vlan: 'VLAN 1 (U*)', link: '1000F' },
    { id: 'lan2', label: 'LAN 2 (2.5GbE)', role: 'lan', vlan: 'VLAN 1 (U*)', link: '2500F' },
    { id: 'lan3', label: 'LAN 3 (1GbE)', role: 'lan', vlan: 'VLAN 1 (U*)', link: '1000F' },
    { id: 'lan4', label: 'LAN 4 (1GbE)', role: 'lan', vlan: 'VLAN 1 (U*), 20 (T)', link: '1000F' }
  ];

  // Outline glyphs matching Lookout JIDU topology icons
  const ICONS: Record<string, string> = {
    pc: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>',
    laptop: '<rect x="4" y="5" width="16" height="10" rx="1.5"/><path d="M2 19h20"/>',
    phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
    tablet: '<rect x="4.5" y="2.5" width="15" height="19" rx="2"/><path d="M11 18.5h2"/>',
    tv: '<rect x="2.5" y="4" width="19" height="13" rx="1.5"/><path d="M8 21h8"/>',
    iot: '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4"/>',
    game: '<rect x="2.5" y="8" width="19" height="9" rx="4"/><path d="M6.5 12.5h3M8 11v3M15.5 11.5h.01M17.5 13.5h.01"/>',
    radio: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3"/>',
    eth: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M8 9v3M12 9v3M16 9v3M9 19v-3h6v3"/>',
    gw: '<rect x="2.5" y="8" width="19" height="8" rx="1.5"/><path d="M6 12h.01M9 12h.01"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>'
  };

  // Vendor brand marks from Lookout JIDU icons.js
  const BRANDS: Record<string, { p: string; c: string }> = {
    apple: {
      p: 'M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701',
      c: 'var(--ink)'
    },
    windows: {
      p: 'M3 3h8.5v8.5H3zM12.5 3H21v8.5h-8.5zM3 12.5h8.5V21H3zM12.5 12.5H21V21h-8.5z',
      c: '#0078D4'
    },
    android: {
      p: 'M18.4395 5.5586c-.675 1.1664-1.352 2.3318-2.0274 3.498-.0366-.0155-.0742-.0286-.1113-.043-1.8249-.6957-3.484-.8-4.42-.787-1.8551.0185-3.3544.4643-4.2597.8203-.084-.1494-1.7526-3.021-2.0215-3.4864a1.1451 1.1451 0 0 0-.1406-.1914c-.3312-.364-.9054-.4859-1.379-.203-.475.282-.7136.9361-.3886 1.5019 1.9466 3.3696-.0966-.2158 1.9473 3.3593.0172.031-.4946.2642-1.3926 1.0177C2.8987 12.176.452 14.772 0 18.9902h24c-.119-1.1108-.3686-2.099-.7461-3.0683-.7438-1.9118-1.8435-3.2928-2.7402-4.1836a12.1048 12.1048 0 0 0-2.1309-1.6875c.6594-1.122 1.312-2.2559 1.9649-3.3848.2077-.3615.1886-.7956-.0079-1.1191a1.1001 1.1001 0 0 0-.8515-.5332c-.5225-.0536-.9392.3128-1.0488.5449zm-.0391 8.461c.3944.5926.324 1.3306-.1563 1.6503-.4799.3197-1.188.0985-1.582-.4941-.3944-.5927-.324-1.3307.1563-1.6504.4727-.315 1.1812-.1086 1.582.4941zM7.207 13.5273c.4803.3197.5506 1.0577.1563 1.6504-.394.5926-1.1038.8138-1.584.4941-.48-.3197-.5503-1.0577-.1563-1.6504.4008-.6021 1.1087-.8106 1.584-.4941z',
      c: '#3DDC84'
    },
    oneplus: {
      p: 'M0 3.74V24h20.26V12.428h-2.256v9.317H2.254V5.995h9.318V3.742zM18.004 0v3.74h-3.758v2.256h3.758v3.758h2.255V5.996H24V3.74h-3.758V0zm-6.45 18.756V8.862H9.562c0 .682-.228 1.189-.577 1.504-.367.297-.91.437-1.556.437h-.245v1.625h2.133v6.31h2.237z',
      c: '#F5010C'
    },
    playstation: {
      p: 'M8.984 2.596v17.547l3.915 1.261V6.688c0-.69.304-1.151.794-.991.636.18.76.814.76 1.505v5.875c2.441 1.193 4.362-.002 4.362-3.152 0-3.237-1.126-4.675-4.438-5.827-1.307-.448-3.728-1.186-5.39-1.502zm4.656 16.241l6.296-2.275c.715-.258.826-.625.246-.818-.586-.192-1.637-.139-2.357.123l-4.205 1.5V14.98l.24-.085s1.201-.42 2.913-.615c1.696-.18 3.785.03 5.437.661 1.848.601 2.04 1.472 1.576 2.072-.465.6-1.622 1.036-1.622 1.036l-8.544 3.107V18.86zM1.807 18.6c-1.9-.545-2.214-1.668-1.352-2.32.801-.586 2.16-1.052 2.16-1.052l5.615-2.013v2.313L4.205 17c-.705.271-.825.632-.239.826.586.195 1.637.15 2.343-.12L8.247 17v2.074c-.12.03-.256.044-.39.073-1.939.331-3.996.196-6.038-.479z',
      c: '#0070D1'
    },
    tplink: {
      p: 'M15.185 0C10.218 0 6.25 3.984 6.25 8.903V10.8h4.99V8.903c0-2.135 1.736-3.863 3.946-3.863 2.187 0 3.708 1.536 3.708 3.815 0 2.257-1.64 3.912-3.827 3.912h-1.878v5.039h1.878c4.874 0 8.819-4.007 8.819-8.952C23.885 3.72 20.2 0 15.185 0zM.115 12.6v4.103c0 .624.523 1.248 1.236 1.248h4.753v4.801c0 .624.523 1.248 1.236 1.248h4.065V12.6Z',
      c: '#4ACBD6'
    },
    xiaomi: {
      p: 'M12 0C8.016 0 4.756.255 2.493 2.516.23 4.776 0 8.033 0 12.012c0 3.98.23 7.235 2.494 9.497C4.757 23.77 8.017 24 12 24c3.983 0 7.243-.23 9.506-2.491C23.77 19.247 24 15.99 24 12.012c0-3.984-.233-7.243-2.502-9.504C19.234.252 15.978 0 12 0zM4.906 7.405h5.624c1.47 0 3.007.068 3.764.827.746.746.827 2.233.83 3.676v4.54a.15.15 0 0 1-.152.147h-1.947a.15.15 0 0 1-.152-.148V11.83c-.002-.806-.048-1.634-.464-2.051-.358-.36-1.026-.441-1.72-.458H7.158a.15.15 0 0 0-.151.147v6.98a.15.15 0 0 1-.152.148H4.906a.15.15 0 0 1-.15-.148V7.554a.15.15 0 0 1 .15-.149zm12.131 0h1.949a.15.15 0 0 1 .15.15v8.892a.15.15 0 0 1-.15.148h-1.949a.15.15 0 0 1-.151-.148V7.554a.15.15 0 0 1 .151-.149zM8.92 10.948h2.046c.083 0 .15.066.15.147v5.352a.15.15 0 0 1-.15.148H8.92a.15.15 0 0 1-.152-.148v-5.352a.15.15 0 0 1 .152-.147Z',
      c: '#FF6900'
    }
  };

  function brandKeyFor(c: MockClient): string | null {
    const v = `${c.vendor || ''} ${c.host || ''}`.toLowerCase();
    if (/apple|macbook|ipad|iphone/.test(v)) return 'apple';
    if (/oneplus/.test(v)) return 'oneplus';
    if (/samsung|android/.test(v)) return 'android';
    if (/tp-?link|archer/.test(v)) return 'tplink';
    if (/xiaomi|redmi/.test(v)) return 'xiaomi';
    if (/sony|ps5|playstation/.test(v)) return 'playstation';
    if (/asustek|ryzen|dell|windows|laptop/.test(v)) return 'windows';
    return null;
  }

  function formatTopoMbps(bps: number): string {
    const v = bps / 1e6;
    if (v >= 100) return v.toFixed(0);
    if (v >= 1) return v.toFixed(1);
    if (v >= 0.01) return v.toFixed(2);
    if (v > 0) return '<0.01';
    return '0';
  }

  function speedDuration(bps: number): number {
    if (bps > 50e6) return 0.45;
    if (bps > 5e6) return 0.9;
    if (bps > 2e5) return 1.8;
    if (bps > 2e4) return 3.5;
    return 0;
  }

  // Rounded orthogonal polyline through points (exact Lookout JIDU rp helper)
  const R = 7;
  function rp(pts: [number, number][]): string {
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      const [x2, y2] = pts[i + 1];
      const a = Math.hypot(x1 - x0, y1 - y0);
      const b = Math.hypot(x2 - x1, y2 - y1);
      const q = Math.min(R, a / 2, b / 2);
      if (q > 0) {
        d += ` L${x1 - ((x1 - x0) / a) * q} ${y1 - ((y1 - y0) / a) * q} Q${x1} ${y1} ${x1 + ((x2 - x1) / b) * q} ${y1 + ((y2 - y1) / b) * q}`;
      }
    }
    const last = pts[pts.length - 1];
    return `${d} L${last[0]} ${last[1]}`;
  }

  interface TopoLink {
    d: string;
    cls: 'f5' | 'f24' | 'fwired' | 'fhot';
    sp: number;
    delay: number;
  }

  interface TopoNode {
    x: number;
    y: number;
    w: number;
    label: string;
    sub: string;
    icon?: string;
    brand?: string | null;
    mac?: string;
    me?: boolean;
    blocked?: boolean;
    sen?: boolean;
    action?: 'wan' | 'router' | 'wifi';
  }

  function computeLayout(cw: number, clients: MockClient[], meta: WanMeta) {
    const NH = 46;
    const G = 16;
    const RG = 12;
    const BUS = 26;
    const RW = 200;
    let NW = 192;
    const now = (typeof performance !== 'undefined' ? performance.now() - startTime : 0) / 1000;

    const byName = (a: MockClient, b: MockClient) =>
      (a.customName || a.host).localeCompare(b.customName || b.host) || a.mac.localeCompare(b.mac);

    const groups: {
      band: '5' | '2.4' | 'wired';
      label: string;
      sub: string;
      cls: 'f5' | 'f24' | 'fwired';
      wired: boolean;
      list: MockClient[];
      bps: number;
      cols: number;
    }[] = [
      {
        band: '5' as const,
        label: '5 GHz radio',
        sub: `Ch. 36, 160 MHz, ${clients.filter((c) => !c.wired && c.band === '5').length} online`,
        cls: 'f5' as const,
        wired: false,
        list: clients.filter((c) => !c.wired && c.band === '5').sort(byName),
        bps: 0,
        cols: 1
      },
      {
        band: '2.4' as const,
        label: '2.4 GHz radio',
        sub: `Ch. 6, 40 MHz, ${clients.filter((c) => !c.wired && c.band === '2.4').length} online`,
        cls: 'f24' as const,
        wired: false,
        list: clients.filter((c) => !c.wired && c.band === '2.4').sort(byName),
        bps: 0,
        cols: 1
      },
      {
        band: 'wired' as const,
        label: 'Wired (LAN)',
        sub: `Ethernet · ${clients.filter((c) => c.wired).length} online`,
        cls: 'fwired' as const,
        wired: true,
        list: clients.filter((c) => c.wired).sort(byName),
        bps: 0,
        cols: 1
      }
    ].filter((g) => g.list.length > 0);

    groups.forEach((g) => {
      g.bps = g.list.reduce((s, d) => s + d.downBps + d.upBps, 0);
    });

    const links: TopoLink[] = [];
    const nodes: TopoNode[] = [];
    const pushLink = (d: string, bps: number, cls: 'f5' | 'f24' | 'fwired' | 'fhot') => {
      const sp = speedDuration(bps);
      links.push({ d, cls, sp, delay: sp ? -(now % sp) : 0 });
    };

    const drawBlock = (
      g: (typeof groups)[number],
      bx: number,
      top: number,
      cols: number,
      dropX: number
    ) => {
      const unit = NW + G;
      const n = g.list.length;
      const busY = top + BUS / 2;
      const tx = (col: number) => bx + G / 2 + col * unit;
      const used = Math.min(cols, n);
      if (!n) return top + RG;

      pushLink(
        rp([[dropX, top], [dropX, busY], ...(dropX === tx(0) ? [] : [[tx(0), busY] as [number, number]])]),
        g.bps,
        g.cls
      );
      if (used > 1 || dropX > tx(0)) {
        links.push({
          d: `M${tx(0)} ${busY} H${Math.max(dropX, tx(used - 1))}`,
          cls: g.cls,
          sp: 0,
          delay: 0
        });
      }

      g.list.forEach((d, i) => {
        const row = Math.floor(i / cols);
        const c = i % cols;
        const y = top + BUS + row * (NH + RG);
        const yc = y + NH / 2;
        const total = d.downBps + d.upBps;
        const cls: 'f5' | 'f24' | 'fwired' | 'fhot' = d.downBps > 50e6 ? 'fhot' : g.cls;
        pushLink(
          rp([
            [tx(c), row ? yc - NH - RG - R : busY],
            [tx(c), yc],
            [tx(c) + G / 2, yc]
          ]),
          d.blocked ? 0 : total,
          cls
        );

        const displayName = (d.customName || d.host) + (d.isYou ? ' (you)' : '');
        const sub = d.blocked
          ? 'Blocked'
          : d.wired
            ? `${d.port ? d.port.split(' ')[0] + ', ' : 'LAN, '}↓ ${formatTopoMbps(d.downBps)} Mbps`
            : `${d.sig ? d.sig + ' dBm, ' : ''}↓ ${formatTopoMbps(d.downBps)} Mbps`;

        nodes.push({
          x: tx(c) + G / 2,
          y,
          w: NW,
          label: displayName,
          sub,
          icon: d.kind,
          brand: brandKeyFor(d),
          mac: d.mac,
          me: !!d.isYou,
          blocked: d.blocked
        });
      });

      return top + BUS + Math.ceil(n / cols) * (NH + RG);
    };

    const wanTotal = meta.rxBps + meta.txBps > 0
      ? meta.rxBps + meta.txBps
      : clients.reduce((s, d) => s + (d.blocked ? 0 : d.downBps + d.upBps), 0);
    const wanTitle = meta.label === 'Excitel' ? 'Excitel Fiber' : `WAN (${meta.device})`;
    const wanSub = meta.latMs != null ? `${meta.ip} · ${meta.latMs} ms` : `${meta.ip} · ${meta.proto.toUpperCase()}`;
    const GAP = 18;
    const unit = NW + G;
    const maxCols = Math.floor((cw - G / 2 - GAP * Math.max(0, groups.length - 1)) / unit);
    let hgt = 220;

    if (groups.length && maxCols >= groups.length && cw >= 600) {
      // Wide tree layout: radios side-by-side, spare columns go to group with most rows
      groups.forEach((g) => (g.cols = 1));
      for (let left = maxCols - groups.length; left > 0; left--) {
        const target = groups
          .filter((g) => g.cols < g.list.length)
          .sort((a, b) => Math.ceil(b.list.length / b.cols) - Math.ceil(a.list.length / a.cols))[0];
        if (!target) break;
        target.cols++;
      }

      const totalWidth = groups.reduce((s, g) => s + g.cols * unit, 0) + GAP * (groups.length - 1);
      const TW = 204;
      const cx = Math.round(cw / 2);
      let bx = Math.max(0, Math.round((cw - totalWidth - G / 2) / 2));

      nodes.push({
        x: cx - TW / 2,
        y: 2,
        w: TW,
        label: wanTitle,
        sub: wanSub,
        icon: 'globe',
        sen: true,
        action: 'wan'
      });
      nodes.push({
        x: cx - TW / 2,
        y: NH + 30,
        w: TW,
        label: 'Jidu AX6000 (Model 6411)',
        sub: `192.168.2.1 · ${clients.length} online`,
        icon: 'gw',
        action: 'router'
      });
      pushLink(`M${cx} ${NH + 2} V${NH + 30}`, wanTotal, 'f5');

      const gy = 2 * NH + 30;
      const ry = gy + 54;
      hgt = ry + NH;

      groups.forEach((g) => {
        const rcx = Math.round(bx + G + (g.cols * unit - G) / 2);
        const my = (gy + ry) / 2;
        pushLink(`M${cx} ${gy} C${cx} ${my + 8}, ${rcx} ${my - 8}, ${rcx} ${ry}`, g.bps, g.cls);
        nodes.push({
          x: rcx - RW / 2,
          y: ry,
          w: RW,
          label: g.label,
          sub: g.sub,
          icon: g.wired ? 'eth' : 'radio',
          action: g.wired ? undefined : 'wifi'
        });
        hgt = Math.max(hgt, drawBlock(g, bx, ry + NH, g.cols, rcx));
        bx += g.cols * unit + GAP;
      });
    } else {
      // Narrow / Mobile indented tree layout
      const cols = Math.max(1, Math.floor((cw - G) / unit));
      if (cols === 1) NW = Math.max(150, Math.min(310, cw - 2 * G));

      nodes.push({
        x: 0,
        y: 2,
        w: NW,
        label: wanTitle,
        sub: wanSub,
        icon: 'globe',
        sen: true,
        action: 'wan'
      });
      nodes.push({
        x: 0,
        y: NH + RG + 10,
        w: NW,
        label: 'Jidu AX6000 (6411)',
        sub: `192.168.2.1 · ${clients.length} online`,
        icon: 'gw',
        action: 'router'
      });
      pushLink(`M${G} ${NH + 2} V${NH + RG + 10}`, wanTotal, 'f5');

      const y = 2 * NH + RG + 10;
      let prev = y;
      hgt = y + RG;

      groups.forEach((g, i) => {
        const top = i ? hgt : y + RG;
        const yc = top + NH / 2;
        pushLink(rp([[G / 2, i ? prev - R : y], [G / 2, yc], [G, yc]]), g.bps, g.cls);
        prev = yc;
        nodes.push({
          x: G,
          y: top,
          w: Math.min(cw - G, Math.max(NW, RW)),
          label: g.label,
          sub: g.sub,
          icon: g.wired ? 'eth' : 'radio',
          action: g.wired ? undefined : 'wifi'
        });
        hgt = Math.max(top + NH + RG, drawBlock(g, G, top + NH, cols, G + G / 2));
      });
    }

    return {
      width: cw + 2,
      height: Math.max(180, Math.ceil(hgt - RG + 4)),
      NH,
      links,
      nodes
    };
  }

  $: layout = computeLayout(boxWidth, $clientsStore, $wanMeta);

  function handleNodeClick(n: TopoNode) {
    if (n.mac) {
      drawerDeviceMac.set(n.mac);
    } else if (n.action === 'wan') {
      go('network', 'wan');
    } else if (n.action === 'router') {
      go('dashboard', 'luci-status');
    } else if (n.action === 'wifi') {
      go('wifi', 'radios');
    }
  }
</script>

{#if tab === 'map'}
  <div class="topo-wrap">
    <div class="topo-head">
      <span class="muted topo-sub">Moving dots show live traffic. Select a device for details.</span>
      <div class="topo-leg">
        <span class="chipx"><i class="sw-d"></i>5 GHz</span>
        <span class="chipx"><i class="sw-c"></i>2.4 GHz</span>
        <span class="chipx"><i class="sw-w"></i>Wired</span>
        <span class="chipx"><i class="sw-y"></i>Heavy</span>
      </div>
    </div>

    <div class="panel topo-card" bind:this={topoBox}>
      <svg
        class="topo"
        viewBox="0 0 {layout.width} {layout.height}"
        width={layout.width}
        height={layout.height}
        role="group"
        aria-label="Network topology map"
      >
        <!-- Links & Animated Live Flow Dots -->
        <g>
          {#each layout.links as l}
            <path class="link" d={l.d} />
            {#if l.sp > 0}
              <path
                class="flow {l.cls}"
                d={l.d}
                style="animation-duration:{l.sp}s;animation-delay:{l.delay.toFixed(3)}s"
              />
            {/if}
          {/each}
        </g>

        <!-- Fixed-Size Rectangular Node Cards -->
        <g>
          {#each layout.nodes as n}
            {@const brand = n.brand ? BRANDS[n.brand] : null}
            <g
              class="node"
              class:me={n.me}
              class:blocked={n.blocked}
              data-dev={n.mac || undefined}
              transform="translate({n.x} {n.y})"
              role="button"
              tabindex="0"
              aria-label="{n.label}, {n.sub}"
              on:click={() => handleNodeClick(n)}
              on:keydown={(e) => e.key === 'Enter' && handleNodeClick(n)}
            >
              <title>{n.label} — {n.sub}</title>
              <rect x="0.5" y="0.5" width={n.w - 1} height={layout.NH - 1} rx="9" />
              <g transform="translate(10 13)">
                {#if brand}
                  <svg width="20" height="20" viewBox="0 0 24 24">
                    <path d={brand.p} style="fill:{brand.c}" />
                  </svg>
                {:else}
                  <svg width="20" height="20" viewBox="0 0 24 24" class="li">
                    {@html ICONS[n.icon || 'pc'] || ICONS.pc}
                  </svg>
                {/if}
              </g>
              <svg x="38" width={n.w - 44} height={layout.NH}>
                <text y="19" class="nt">{n.label}</text>
                <text y="34" class="ns" class:sen={n.sen}>{n.sub}</text>
              </svg>
            </g>
          {/each}
        </g>
      </svg>
    </div>
  </div>
{:else}
  <div class="panel">
    <div class="panel-h">
      <h2>JIDU AX6000 Physical DSA Switch Ports</h2>
      <button type="button" class="btn sm" on:click={() => go('network', 'devices')}>Edit Bridge VLANs</button>
    </div>
    <div class="panel-b">
      <div class="port-strip">
        {#each ports as p}
          {@const st = devStatus[p.id] || {}}
          <div class="port-card">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <b>{p.label}</b>
              <span class="tag {st.up !== false ? 'good' : 'crit'}">{st.speed || p.link}</span>
            </div>
            <div class="muted" style="font-size:12px;margin-top:6px">Bridge Role: <b>{p.role.toUpperCase()}</b></div>
            <div class="muted" style="font-size:12px">VLAN: {p.vlan}</div>
            <div class="mono dim" style="font-size:11px;margin-top:6px">
              RX {formatBytes(st?.statistics?.rx_bytes || 0)} · TX {formatBytes(st?.statistics?.tx_bytes || 0)}
            </div>
          </div>
        {/each}
      </div>
    </div>
  </div>
{/if}

<LuciMap rows={[
  { setting: 'Physical Port Status & Counters', luci: 'Network → Interfaces → Devices', uci: 'network.cfg_br_lan', ubus: 'network.device.status' },
  { setting: 'DSA Bridge VLAN Filtering', luci: 'Network → Interfaces → Devices → Bridge VLAN filtering', uci: 'network.@bridge-vlan[*]', ubus: 'uci get network' }
]} />

<style>
  .topo-wrap {
    display: grid;
    gap: 12px;
  }

  .topo-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px 12px;
  }

  .topo-sub {
    font-size: 13px;
  }

  .topo-leg {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
  }

  .chipx {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 26px;
    padding: 0 10px;
    border-radius: 999px;
    background: var(--panel);
    border: 1px solid var(--line);
    box-shadow: var(--shadow-sm);
    color: var(--ink-dim);
    font-size: 12px;
    font-weight: 500;
    white-space: nowrap;
  }

  .chipx i {
    width: 10px;
    height: 3px;
    border-radius: 2px;
    display: inline-block;
  }

  .chipx .sw-d { background: var(--accent); }
  .chipx .sw-c { background: var(--cyan); }
  .chipx .sw-w { background: var(--good); }
  .chipx .sw-y { background: var(--warn); }

  .topo-card {
    padding: 20px;
    overflow: hidden;
    border-radius: 18px;
  }

  svg.topo {
    display: block;
    max-width: 100%;
    height: auto;
  }

  .node {
    cursor: pointer;
  }

  .node rect {
    fill: var(--panel-2);
    stroke: var(--line-strong);
    stroke-width: 1;
    transition: stroke 0.15s, fill 0.15s;
  }

  :root[data-theme="dark"] .node rect {
    fill: #1b1d22;
    stroke: var(--line-strong);
  }

  .node:hover rect,
  :root[data-theme="dark"] .node:hover rect {
    stroke: var(--accent);
    stroke-width: 1.5;
  }

  .node:focus {
    outline: none;
  }

  .node:focus-visible rect,
  .node.me rect,
  :root[data-theme="dark"] .node:focus-visible rect,
  :root[data-theme="dark"] .node.me rect {
    stroke: var(--accent);
    stroke-width: 2;
  }

  .node.blocked rect {
    stroke: var(--crit);
    opacity: 0.7;
  }

  .node .nt {
    fill: var(--ink);
    font-size: 12px;
    font-family: var(--font-body);
    font-weight: 500;
  }

  .node .ns {
    fill: var(--muted);
    font-size: 10.5px;
    font-family: var(--font-body);
  }

  .node svg.li {
    fill: none;
    stroke: var(--ink-dim);
    stroke-width: 1.6;
    stroke-linecap: round;
    stroke-linejoin: round;
    display: block;
  }

  .link {
    fill: none;
    stroke: var(--line-strong);
    stroke-width: 1.5;
  }

  .flow {
    fill: none;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-dasharray: 2 10;
    animation: topo-dash linear infinite;
  }

  .flow.f5 { stroke: var(--accent); }
  .flow.f24 { stroke: var(--cyan); }
  .flow.fwired { stroke: var(--good); }
  .flow.fhot { stroke: var(--warn); }

  @keyframes topo-dash {
    to { stroke-dashoffset: -48; }
  }

  .port-strip {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
    gap: 12px;
  }

  .port-card {
    padding: 14px;
    border-radius: 12px;
    border: 1px solid var(--line);
    background: var(--panel-2);
  }
</style>
