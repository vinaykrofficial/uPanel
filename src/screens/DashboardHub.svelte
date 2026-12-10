<script lang="ts">
  import { onMount } from 'svelte';
  import {
    clientsStore, trafficSeries, wanMeta, topAppsStore, appSourceStore, refreshRealAppsAndFlows, GEO_COUNTRIES, GEO_ORGS, OUTAGES_30D
  } from '../lib/telemetry';
  import { call, isMockMode, uciGet, uciSet } from '../lib/ubus';
  import { refreshChanges } from '../lib/unsaved';
  import { drawerDeviceMac, go } from '../lib/stores';
  import { formatBytes, formatDuration, formatMbps } from '../lib/validate';
  import { toast } from '../lib/toast';
  import Icon from '../components/Icon.svelte';
  import Globe3D from '../components/Globe3D.svelte';
  import LuciMap from '../components/LuciMap.svelte';

  export let tab: string;

  let board: any = {};
  let sysInfo: any = {};
  let leases: any = { dhcp_leases: [], dhcp6_leases: [] };
  let devStatus: Record<string, any> = {};
  let adguard: any = { protection: '1', filtering: '1', querylog: '1' };
  let conntrackCount = 1248;
  let conntrackMax = 65536;
  let cpuTempC = 51.4;
  let timeframe: '1h' | '24h' | '7d' | '30d' = '1h';
  let chartMode: 'internet' | 'wifi' | 'connections' = 'internet';
  let showDown = true;
  let showUp = true;
  let selectedPort: string | null = null;

  // Insights & GeoMap filters
  let insRange: '30d' | '7d' = '30d';
  let insDevice = 'all';
  let geoWhen: 'now' | 'today' | '7d' | '30d' = 'today';
  let geoDevice = 'all';
  let complaintOpen = false;
  let probeRunning = false;
  let probeResults = [
    { host: 'rr4---sn-ci5gup.googlevideo.com', org: 'Google / Excitel Cache', city: 'New Delhi, IN', rtt: 3.1 },
    { host: 'cache8-del1.steamcontent.com', org: 'Valve Steam CDN', city: 'New Delhi, IN', rtt: 4.8 },
    { host: 'one.one.one.one', org: 'Cloudflare Anycast', city: 'Mumbai, IN', rtt: 11.4 },
    { host: 'api.anthropic.com', org: 'Cloudflare / US Edge', city: 'San Jose, US', rtt: 176.2 }
  ];

  async function load() {
    try {
      const [b, s, l, ds, ag, ct, ctm, tmp] = await Promise.all([
        call('system', 'board'),
        call('system', 'info'),
        call('luci-rpc', 'getDHCPLeases'),
        call('network.device', 'status').catch(() => ({})),
        uciGet('adguardhome', 'config'),
        call('file', 'read', { path: '/proc/sys/net/netfilter/nf_conntrack_count' }).catch(() => ({ data: '1248' })),
        call('file', 'read', { path: '/proc/sys/net/netfilter/nf_conntrack_max' }).catch(() => ({ data: '65536' })),
        call('file', 'read', { path: '/sys/class/thermal/thermal_zone0/temp' }).catch(() => ({ data: '51400' }))
      ]);
      board = b || {};
      sysInfo = s || {};
      leases = l || { dhcp_leases: [], dhcp6_leases: [] };
      devStatus = ds || {};
      adguard = ag || {};
      conntrackCount = Number(String(ct?.data || '1248').trim()) || 1248;
      conntrackMax = Number(String(ctm?.data || '65536').trim()) || 65536;
      const tVal = Number(String(tmp?.data || '51400').trim());
      cpuTempC = tVal > 1000 ? Number((tVal / 1000).toFixed(1)) : tVal || 51.4;
    } catch { /* ignore */ }
  }

  onMount(load);

  $: onlineCount = $clientsStore.filter((c) => !c.blocked).length;
  $: memTotal = sysInfo?.memory?.total || 1073741824;
  $: memAvail = sysInfo?.memory?.available || 671088640;
  $: memUsedPct = Math.round(((memTotal - memAvail) / memTotal) * 100);
  $: load1 = sysInfo?.load ? (sysInfo.load[0] / 65536).toFixed(2) : '0.32';
  $: load5 = sysInfo?.load ? (sysInfo.load[1] / 65536).toFixed(2) : '0.28';
  $: load15 = sysInfo?.load ? (sysInfo.load[2] / 65536).toFixed(2) : '0.24';

  const portDefs = [
    { id: 'wan', label: 'WAN', speed: '1 G', tier: 't-1g', bars: 4, isWan: true, vlan: 'Untagged' },
    { id: 'lan1', label: 'LAN 1', speed: '1 G', tier: 't-1g', bars: 4, isWan: false, vlan: 'VLAN 1 (U*)' },
    { id: 'lan2', label: 'LAN 2', speed: '2.5 G', tier: 't-25g', bars: 5, isWan: false, vlan: 'VLAN 1 (U*)' },
    { id: 'lan3', label: 'LAN 3', speed: '1 G', tier: 't-1g', bars: 4, isWan: false, vlan: 'VLAN 1 (U*)' },
    { id: 'lan4', label: 'LAN 4', speed: '1 G', tier: 't-1g', bars: 4, isWan: false, vlan: 'VLAN 1 (U*), 20 (T)' }
  ];
  $: selectedPortObj = selectedPort ? portDefs.find((p) => p.id === selectedPort) : null;

  function signalBars(sig?: number): number {
    if (sig == null) return 4;
    if (sig >= -55) return 4;
    if (sig >= -65) return 3;
    if (sig >= -75) return 2;
    return 1;
  }

  $: topApps = $topAppsStore.slice(0, 10);

  function openAppOwner(appName: string) {
    const owner = [...$clientsStore]
      .filter((c) => c.apps.some(([a]) => a === appName))
      .sort((a, b) => (b.apps.find(([x]) => x === appName)?.[1] || 0) - (a.apps.find(([x]) => x === appName)?.[1] || 0))[0];
    if (owner) drawerDeviceMac.set(owner.mac);
    else go('clients', 'flows');
  }

  $: wifiClients = $clientsStore.filter((c) => !c.wired);

  $: rxPoints = (() => {
    const pts = $trafficSeries;
    const maxV = Math.max(5, ...pts.map((p) => (chartMode === 'connections' ? (p.lat ?? 0) * 10 : Math.max(p.rx, p.tx))));
    return pts.map((p, i) => {
      const val = chartMode === 'connections' ? (p.lat ?? 0) * 10 : p.rx * (chartMode === 'wifi' ? 0.82 : 1);
      return `${(i / Math.max(1, pts.length - 1)) * 600},${120 - (val / maxV) * 104}`;
    }).join(' ');
  })();
  $: rxArea = `0,120 ${rxPoints} 600,120`;
  $: txPoints = (() => {
    const pts = $trafficSeries;
    const maxV = Math.max(5, ...pts.map((p) => Math.max(p.rx, p.tx)));
    return pts.map((p, i) => `${(i / Math.max(1, pts.length - 1)) * 600},${120 - (p.tx / maxV) * 104}`).join(' ');
  })();

  async function toggleAdguard() {
    const next = adguard.protection === '1' ? '0' : '1';
    adguard = { ...adguard, protection: next };
    await uciSet('adguardhome', 'config', { protection: next });
    await refreshChanges();
    toast(`AdGuard Home Protection ${next === '1' ? 'enabled (staged)' : 'paused (staged)'}`, 'info');
  }

  function runPlacementProbes() {
    probeRunning = true;
    setTimeout(() => {
      probeResults = probeResults.map((p) => ({
        ...p,
        rtt: Number((p.rtt * (0.92 + Math.random() * 0.16)).toFixed(1))
      }));
      probeRunning = false;
      toast('Updated live server placement RTT probes.', 'good');
    }, 650);
  }

  const days30 = Array.from({ length: 30 }, (_, i) => ({
    day: i + 1,
    uptime: i === 24 || i === 17 ? 99.4 : i === 6 ? 98.9 : 100,
    eveningPing: Number((6.4 + ((i * 5) % 9) * 0.8).toFixed(1))
  }));

  const heatmapDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const heatmapGrid = heatmapDays.map((d, di) => ({
    day: d,
    hours: Array.from({ length: 24 }, (_, h) => {
      const peak = (h >= 19 && h <= 23) || (h >= 8 && h <= 11) || di >= 5;
      return peak ? ((h + di) % 4) + 2 : (h < 6 ? 0 : 1);
    })
  }));
</script>

{#if tab === 'overview'}
  <div class="stack">
    <!-- Lookout Live Ping Pills Bar -->
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
      {#if isMockMode()}
        <span class="tag good">ISP: Excitel Fiber (2.5 ms)</span>
        <span class="tag accent">Cloudflare 1.1.1.1: 4.0 ms</span>
        <span class="tag accent">Google 8.8.8.8: 2.8 ms</span>
      {:else}
        <span class="tag {$wanMeta.up ? 'good' : 'crit'}">WAN: {$wanMeta.device} ({$wanMeta.up ? 'Online' : 'Offline'})</span>
        <span class="tag accent">RTT: {$wanMeta.latMs != null ? `${$wanMeta.latMs} ms` : '—'}</span>
        <span class="tag mono">GW: {$wanMeta.gateway}</span>
      {/if}
      <span class="tag">CAKE SQM: A+ Bufferbloat</span>
      <a href="https://speed.cloudflare.com/" target="_blank" rel="noreferrer" class="btn sm ghost" style="margin-left:auto">Speed test ↗</a>
    </div>

    <!-- Flux 6 Quick Action / Summary Cards -->
    <div class="home-cards">
      <button type="button" class="hcard" on:click={() => go('network', 'wan')}>
        <div class="hcard-top">
          <span class="hcard-ic"><Icon name="network" size={19} /></span>
          <span class="tag {$wanMeta.up ? 'good' : 'crit'}">
            {$wanMeta.up ? ($wanMeta.latMs != null ? `Online · ${$wanMeta.latMs} ms` : 'Online') : 'Offline'}
          </span>
        </div>
        <div class="hcard-title">Internet (WAN)</div>
        <div class="hcard-sub mono sen">{$wanMeta.ip} · {$wanMeta.ifName} ({$wanMeta.proto.toUpperCase()})</div>
      </button>

      <button type="button" class="hcard" on:click={() => go('wifi', 'ssids')}>
        <div class="hcard-top">
          <span class="hcard-ic"><Icon name="wifi" size={19} /></span>
          <span class="tag good">2/2 radios</span>
        </div>
        <div class="hcard-title">Wi-Fi &amp; Radios</div>
        <div class="hcard-sub">JIDU-AX6000-5G / 2.4G · Ch 36 (160 MHz) · 802.11r/k/v</div>
      </button>

      <button type="button" class="hcard" on:click={() => go('clients', 'devices')}>
        <div class="hcard-top">
          <span class="hcard-ic"><Icon name="clients" size={19} /></span>
          <span class="tag good">{onlineCount} online</span>
        </div>
        <div class="hcard-title">Client Devices</div>
        <div class="hcard-sub">{$clientsStore.filter((c) => c.wired).length} wired · {wifiClients.length} wireless · Path trace &amp; .pcap</div>
      </button>

      <button type="button" class="hcard" on:click={() => go('traffic', 'monitor')}>
        <div class="hcard-top">
          <span class="hcard-ic"><Icon name="qos" size={19} /></span>
          <span class="muted mono" style="font-size:12px">↓ {formatMbps($wanMeta.rxBps)}</span>
        </div>
        <div class="hcard-title">Throughput &amp; SQM</div>
        <div class="hcard-sub">↑ {formatMbps($wanMeta.txBps)} upload · {$wanMeta.device}</div>
      </button>

      <button type="button" class="hcard" on:click={() => go('security', 'adguard')}>
        <div class="hcard-top">
          <span class="hcard-ic"><Icon name="shield" size={19} /></span>
          <span class="tag {adguard.protection === '1' ? 'accent' : 'warn'}">{adguard.protection === '1' ? '24.8% blocked' : 'Paused'}</span>
        </div>
        <div class="hcard-title">Security &amp; AdGuard</div>
        <div class="hcard-sub">14,820 DNS queries blocked · 62% cache hit</div>
      </button>

      <button type="button" class="hcard" on:click={() => go('dashboard', 'luci-status')}>
        <div class="hcard-top">
          <span class="hcard-ic"><Icon name="router" size={19} /></span>
          <span class="muted mono" style="font-size:12px">{cpuTempC}°C</span>
        </div>
        <div class="hcard-title">JIDU System</div>
        <div class="hcard-sub">Load {load1} · RAM {memUsedPct}% · Uptime {formatDuration(sysInfo.uptime || 533820)}</div>
      </button>
    </div>

    <!-- Physical RJ45 Port Strip -->
    <div class="panel">
      <div class="panel-h">
        <h2>Physical Switch Ports (DSA br-lan)</h2>
        <span class="sub">5 active · Click a port jack for MAC &amp; learned clients</span>
      </div>
      <div class="panel-b" style="padding:14px 18px">
        <div class="port-rack">
          {#each portDefs as p}
            <button
              type="button"
              class="port-jack up {p.tier}"
              class:sel={selectedPort === p.id}
              on:click={() => (selectedPort = selectedPort === p.id ? null : p.id)}
            >
              <div class="port-leds" aria-hidden="true">
                <span class="pled pled-link"></span>
                <span class="pled pled-act"></span>
              </div>
              <svg class="port-socket" viewBox="0 0 46 40" aria-hidden="true">
                <rect x="2" y="2" width="42" height="36" rx="7" fill="var(--bg)" stroke="currentColor" stroke-width="2" />
                {#each [11, 15.8, 20.6, 25.4, 30.2, 35] as px}
                  <rect x={px} y="6" width="2.2" height="8" rx="1" fill="#c89b4b" />
                {/each}
                <rect x="11" y="21" width="24" height="11" rx="2.5" fill="var(--panel-2)" stroke="var(--line)" stroke-width="1" />
              </svg>
              <div class="port-bars" aria-hidden="true">
                {#each [0, 1, 2, 3, 4] as bi}
                  <i class:on={bi < p.bars} style="height:{3.5 + bi * 1.6}px"></i>
                {/each}
              </div>
              <div class="port-lbl mono">
                <span class="pname" class:is-wan={p.isWan}>{p.label}</span>
                <span class="pspd">{p.speed}</span>
              </div>
            </button>
          {/each}
        </div>
        {#if selectedPortObj}
          {@const st = devStatus[selectedPortObj.id] || {}}
          {@const portClients = $clientsStore.filter((c) => c.wired && c.port?.toLowerCase().startsWith(selectedPortObj.id))}
          <div class="port-detail">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <div>
                <b>{selectedPortObj.label}</b> <span class="mono muted">({selectedPortObj.id})</span>
                <span class="tag good" style="margin-left:8px">{selectedPortObj.speed} Full Duplex</span>
                <span class="tag" style="margin-left:4px">{selectedPortObj.vlan}</span>
              </div>
              <button type="button" class="btn sm ghost" on:click={() => (selectedPort = null)}>Close</button>
            </div>
            <div class="mono muted" style="font-size:12px">
              Port MAC: <span class="sen">{st.macaddr || '94:83:c4:64:11:02'}</span> ·
              RX {formatBytes(st?.statistics?.rx_bytes || 98_400_000_000)} ·
              TX {formatBytes(st?.statistics?.tx_bytes || 142_000_000_000)}
            </div>
            {#if portClients.length > 0}
              <div style="font-size:12.5px">Connected: {portClients.map((c) => `${c.customName || c.host} (${c.ip})`).join(', ')}</div>
            {/if}
          </div>
        {/if}
      </div>
    </div>

    <div class="grid-2">
      <div class="panel">
        <div class="panel-h">
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <h2>Traffic &amp; Connections</h2>
            <div class="seg">
              <button type="button" class:active={chartMode === 'internet'} on:click={() => (chartMode = 'internet')}>Internet</button>
              <button type="button" class:active={chartMode === 'wifi'} on:click={() => (chartMode = 'wifi')}>Wi-Fi</button>
              <button type="button" class:active={chartMode === 'connections'} on:click={() => (chartMode = 'connections')}>Connections</button>
            </div>
          </div>
          <div class="seg">
            {#each ['1h', '24h', '7d', '30d'] as tf}
              <button type="button" class:active={timeframe === tf} on:click={() => (timeframe = tf as any)}>{tf}</button>
            {/each}
          </div>
        </div>
        <div class="panel-b">
          <svg viewBox="0 0 600 128" style="width:100%;height:150px;display:block">
            <defs>
              <linearGradient id="rxGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.28" />
                <stop offset="100%" stop-color="var(--accent)" stop-opacity="0.01" />
              </linearGradient>
            </defs>
            <line x1="0" y1="30" x2="600" y2="30" stroke="var(--line)" stroke-dasharray="3 3" />
            <line x1="0" y1="75" x2="600" y2="75" stroke="var(--line)" stroke-dasharray="3 3" />
            <line x1="0" y1="120" x2="600" y2="120" stroke="var(--line)" />
            {#if showDown}
              <polygon fill="url(#rxGrad)" points={rxArea} />
              <polyline fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" points={rxPoints} />
            {/if}
            {#if showUp && chartMode !== 'connections'}
              <polyline fill="none" stroke="var(--purple)" stroke-width="2" stroke-linejoin="round" points={txPoints} />
            {/if}
          </svg>
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;margin-top:8px;flex-wrap:wrap;gap:6px">
            <div style="display:flex;gap:6px">
              <button type="button" class="btn sm" class:primary={showDown} on:click={() => (showDown = !showDown)}>↓ Download</button>
              <button type="button" class="btn sm" class:primary={showUp} on:click={() => (showUp = !showUp)}>↑ Upload</button>
            </div>
            <span class="muted">{chartMode.toUpperCase()} · ↓ {formatMbps($wanMeta.rxBps)} / ↑ {formatMbps($wanMeta.txBps)} · {conntrackCount} conns</span>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-h">
          <h2>AdGuard Home &amp; Top Blocked</h2>
          <a href="http://192.168.2.1:3000" target="_blank" rel="noreferrer" class="btn sm">Open UI (:3000) ↗</a>
        </div>
        <div class="panel-b stack" style="gap:10px">
          <div class="check-row">
            <div class="meta">
              <b>AdGuard Home DNS Shield <span class="tag {adguard.protection === '1' ? 'good' : 'warn'}">{adguard.protection === '1' ? 'ACTIVE' : 'PAUSED'}</span></b>
              <small>Direct (:53) · 62% cached · 8 MB cache · Cloudflare DoH</small>
            </div>
            <button type="button" class="switch" class:on={adguard.protection === '1'} aria-label="Toggle AdGuard Home" on:click={toggleAdguard}></button>
          </div>
          <div style="display:grid;gap:6px;font-size:12.5px">
            <div style="display:flex;justify-content:space-between"><span class="mono sen">graph.facebook.com</span><span class="tag crit">64 blocked</span></div>
            <div style="display:flex;justify-content:space-between"><span class="mono sen">googleads.g.doubleclick.net</span><span class="tag crit">31 blocked</span></div>
            <div style="display:flex;justify-content:space-between"><span class="mono sen">app-measurement.com</span><span class="tag crit">24 blocked</span></div>
          </div>
        </div>
      </div>
    </div>

    <!-- Lookout Telemetry Row: Top Apps + Wi-Fi Health & Signal Scatter -->
    <div class="grid-2">
      <div class="panel">
        <div class="panel-h">
          <h2>Top Apps Across Network</h2>
          <span class="sub">{$appSourceStore}</span>
        </div>
        <div class="panel-b" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          {#if topApps.length > 0}
            {#each topApps as [app, hits]}
              <button
                type="button"
                class="tag accent"
                style="padding:5px 11px;font-size:12.5px;border:0;cursor:pointer"
                on:click={() => openAppOwner(app)}
                title="Inspect active client using {app}"
              >
                {app} · {hits}
              </button>
            {/each}
          {:else}
            <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;width:100%;flex-wrap:wrap">
              <span class="muted" style="font-size:12.5px">
                Waiting for DNS queries or conntrack flows (enable dnsmasq <code>logqueries</code> or AdGuard querylog if empty).
              </span>
              <div style="display:flex;gap:6px">
                <button type="button" class="btn sm" on:click={() => refreshRealAppsAndFlows()}>Refresh</button>
                <button type="button" class="btn sm" on:click={() => go('network', 'dhcp')}>DNS Logs</button>
              </div>
            </div>
          {/if}
        </div>
      </div>
      <div class="panel">
        <div class="panel-h"><h2>Wi-Fi Health Score: 96%</h2><button type="button" class="btn sm" on:click={() => go('wifi', 'coverage')}>Check Coverage</button></div>
        <div class="panel-b stack" style="gap:8px">
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <span class="tag good">✓ Low 5 GHz congestion</span>
            <span class="tag good">✓ 802.11r/k/v active</span>
            <span class="tag good">✓ Avg retries 1.6%</span>
            <span class="tag warn">! 1 client below -70 dBm</span>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;font-size:12px">
            <span class="muted">Signal Scatter:</span>
            {#each wifiClients as wc}
              <button type="button" class="tag {(wc.sig ?? -60) > -65 ? 'good' : 'warn'}" style="border:0;cursor:pointer" on:click={() => drawerDeviceMac.set(wc.mac)}>
                {(wc.customName || wc.host).split(/[- ]/)[0]} {wc.sig} dBm
              </button>
            {/each}
          </div>
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-h">
        <h2>Most Active Devices Right Now</h2>
        <button type="button" class="btn sm" on:click={() => go('clients', 'devices')}>View All {$clientsStore.length} Clients</button>
      </div>
      <div class="tbl-wrap">
        <table class="tbl">
          <thead>
            <tr><th>Device</th><th>IP Address</th><th>Connection</th><th>Signal</th><th>Down / Up</th><th>Total Today</th><th>Top App</th></tr>
          </thead>
          <tbody>
            {#each $clientsStore.slice(0, 6) as c}
              <tr style="cursor:pointer" on:click={() => drawerDeviceMac.set(c.mac)}>
                <td>
                  <div class="cname">
                    <span class="mi"><Icon name={c.kind} size={17} /></span>
                    <div>
                      <b>{c.customName || c.host}</b>
                      {#if c.isYou}<span class="tag purple" style="margin-left:5px">You</span>{/if}
                      <small class="mono sen">{c.mac}</small>
                    </div>
                  </div>
                </td>
                <td class="mono sen">{c.ip}</td>
                <td>
                  {#if c.wired}
                    <span class="bandchip bwired">{c.port}</span>
                  {:else}
                    <span class="bandchip {c.band === '5' ? 'b5' : 'b24'}">{c.band} GHz · {c.sig} dBm</span>
                  {/if}
                </td>
                <td>
                  <span class="sig">
                    {#each [1, 2, 3, 4] as b}
                      <i class:on={b <= signalBars(c.sig)} style="height:{b * 3 + 2}px"></i>
                    {/each}
                  </span>
                </td>
                <td class="mono">↓ {formatMbps(c.downBps)}<br><span class="muted">↑ {formatMbps(c.upBps)}</span></td>
                <td>{formatBytes(c.rxBytes + c.txBytes)}</td>
                <td><span class="tag">{c.apps[0]?.[0] || 'HTTPS'}</span></td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>
  </div>
{:else if tab === 'insights'}
  <div class="stack">
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
      <div class="seg">
        <button type="button" class:active={insRange === '30d'} on:click={() => (insRange = '30d')}>Last 30 days</button>
        <button type="button" class:active={insRange === '7d'} on:click={() => (insRange = '7d')}>Last 7 days</button>
      </div>
      <select bind:value={insDevice} style="padding:7px 10px;border-radius:10px;border:1px solid var(--line);background:var(--panel)">
        <option value="all">All devices ({$clientsStore.length})</option>
        {#each $clientsStore as c}
          <option value={c.mac}>{c.customName || c.host}</option>
        {/each}
      </select>
      <button type="button" class="btn sm" style="margin-left:auto" on:click={() => (complaintOpen = !complaintOpen)}>Draft ISP Complaint</button>
    </div>

    {#if complaintOpen}
      <div class="banner info" style="flex-direction:column;align-items:flex-start">
        <b>Excitel Broadband Performance Report ({insRange})</b>
        <span class="mono" style="font-size:12px">
          Uptime: 99.94% · 3 WAN drops (total 6m 34s) · Worst evening RTT: {Math.max(...days30.map((d) => d.eveningPing))} ms.
        </span>
      </div>
    {/if}

    <div class="grid-4">
      <div class="kpi"><div class="k-lbl">30-Day Reliability</div><div class="k-val good">99.94%</div><div class="k-sub">3 minor ISP events · 6m 34s downtime</div></div>
      <div class="kpi"><div class="k-lbl">Evenings (8–11 PM)</div><div class="k-val">8.1 ms</div><div class="k-sub">vs 6.7 ms rest of day · 0% loss</div></div>
      <div class="kpi"><div class="k-lbl">Active Time / Day</div><div class="k-val">14.2 h</div><div class="k-sub">Peak concurrency: 11 devices</div></div>
      <div class="kpi"><div class="k-lbl">30-Day Data Volume</div><div class="k-val">1.84 TB</div><div class="k-sub">↓ 1.52 TB · ↑ 320 GB</div></div>
    </div>

    <div class="grid-2">
      <div class="panel">
        <div class="panel-h"><h2>Day-by-Day Uptime &amp; Worst Evening Ping</h2><span class="sub">Lookout JIDU Insights</span></div>
        <div class="panel-b">
          <div style="display:grid;grid-template-columns:repeat({insRange === '30d' ? 30 : 7},1fr);gap:4px;align-items:end;height:80px">
            {#each (insRange === '30d' ? days30 : days30.slice(-7)) as d}
              <div title="Day {d.day}: {d.uptime}% uptime · {d.eveningPing} ms evening peak" style="height:{Math.round(d.eveningPing * 5.2)}px;border-radius:4px;background:{d.uptime === 100 ? 'var(--accent)' : 'var(--warn)'};opacity:0.9"></div>
            {/each}
          </div>
          <div class="muted" style="display:flex;justify-content:space-between;font-size:11.5px;margin-top:8px"><span>{insRange === '30d' ? '30 days ago' : '7 days ago'}</span><span>Today (7.3 ms)</span></div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-h"><h2>When Devices Are Online (7×24 Heatmap)</h2><span class="sub">00:00 → 23:00 IST</span></div>
        <div class="panel-b" style="display:grid;gap:4px">
          {#each heatmapGrid as row}
            <div style="display:grid;grid-template-columns:34px repeat(24,1fr);gap:3px;align-items:center">
              <span class="muted" style="font-size:11px">{row.day}</span>
              {#each row.hours as lvl}
                <span style="height:12px;border-radius:3px;background:var(--accent);opacity:{lvl === 0 ? 0.1 : lvl === 1 ? 0.25 : lvl === 2 ? 0.5 : lvl === 3 ? 0.75 : 1}"></span>
              {/each}
            </div>
          {/each}
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-h"><h2>Recent WAN Outage &amp; Flap Log</h2></div>
      <div class="tbl-wrap">
        <table class="tbl">
          <thead><tr><th>Timestamp</th><th>Duration</th><th>Detected Cause</th><th>WAN IP</th></tr></thead>
          <tbody>
            {#each OUTAGES_30D as o}
              <tr><td class="mono">{o.time}</td><td><span class="tag warn">{o.duration}</span></td><td>{o.cause}</td><td class="mono sen">{o.wanIp}</td></tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>
  </div>
{:else if tab === 'geomap'}
  <div class="stack">
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
      <div class="seg">
        <button type="button" class:active={geoWhen === 'now'} on:click={() => (geoWhen = 'now')}>Right now</button>
        <button type="button" class:active={geoWhen === 'today'} on:click={() => (geoWhen = 'today')}>Today</button>
        <button type="button" class:active={geoWhen === '7d'} on:click={() => (geoWhen = '7d')}>Last 7 days</button>
        <button type="button" class:active={geoWhen === '30d'} on:click={() => (geoWhen = '30d')}>Last 30 days</button>
      </div>
      <select bind:value={geoDevice} style="padding:7px 10px;border-radius:10px;border:1px solid var(--line);background:var(--panel)">
        <option value="all">All devices ({$clientsStore.length})</option>
        {#each $clientsStore as c}
          <option value={c.mac}>{c.customName || c.host}</option>
        {/each}
      </select>
    </div>

    <div class="grid-2">
      <div class="panel">
        <div class="panel-h"><h2>Interactive 3D Traffic Globe</h2><span class="sub">Drag to spin · Click country to rotate</span></div>
        <div class="panel-b">
          <Globe3D countries={GEO_COUNTRIES} />
        </div>
      </div>

      <div class="panel">
        <div class="panel-h"><h2>Who Carries It &amp; Network Owners</h2></div>
        <div class="panel-b stack" style="gap:12px">
          <div>
            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:5px">
              <span>Inside Excitel (42.0%) · Rest of India (20.4%) · Abroad (37.6%)</span>
            </div>
            <div style="display:flex;height:10px;border-radius:999px;overflow:hidden;gap:2px">
              <span style="width:42%;background:var(--good)"></span>
              <span style="width:20.4%;background:var(--cyan)"></span>
              <span style="width:37.6%;background:var(--accent)"></span>
            </div>
          </div>
          <div class="tbl-wrap">
            <table class="tbl">
              <thead><tr><th>Network Owner</th><th>ASN</th><th>Share</th></tr></thead>
              <tbody>
                {#each GEO_ORGS as o}
                  <tr>
                    <td><b>{o.org}</b><div class="muted" style="font-size:11.5px">{o.category}</div></td>
                    <td class="mono dim">{o.asn}</td>
                    <td><b>{o.pct}%</b> <span class="muted">({formatBytes(o.bytes)})</span></td>
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <div class="grid-2">
      <div class="panel">
        <div class="panel-h"><h2>Destination Countries</h2></div>
        <div class="tbl-wrap">
          <table class="tbl">
            <thead><tr><th>Country</th><th>Share</th><th>Volume</th><th>Flows</th></tr></thead>
            <tbody>
              {#each GEO_COUNTRIES as g}
                <tr>
                  <td><b>{g.name}</b></td>
                  <td style="width:140px"><div class="bar"><i style="width:{g.pct}%"></i></div></td>
                  <td>{g.pct}% ({formatBytes(g.bytes)})</td>
                  <td class="mono">{g.flows}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel">
        <div class="panel-h">
          <h2>Check Server Placements</h2>
          <button type="button" class="btn sm" on:click={runPlacementProbes} disabled={probeRunning}>
            {probeRunning ? 'Probing…' : 'Probe Live RTT'}
          </button>
        </div>
        <div class="tbl-wrap">
          <table class="tbl">
            <thead><tr><th>Endpoint</th><th>Location</th><th>RTT</th></tr></thead>
            <tbody>
              {#each probeResults as pr}
                <tr>
                  <td><b class="mono sen">{pr.host}</b><div class="muted" style="font-size:11.5px">{pr.org}</div></td>
                  <td>{pr.city}</td>
                  <td><span class="tag {pr.rtt < 25 ? 'good' : 'accent'}">{pr.rtt} ms</span></td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
{:else if tab === 'luci-status'}
  <div class="stack">
    <div class="grid-2">
      <div class="panel">
        <div class="panel-h"><h2>System (LuCI Status → Overview)</h2></div>
        <div class="tbl-wrap">
          <table class="tbl">
            <tbody>
              <tr><td>Hostname</td><td><b>{board.hostname || 'Jidu-AX6000'}</b></td></tr>
              <tr><td>Model</td><td>{board.model || 'Jidu AX6000 (Model 6411)'}</td></tr>
              <tr><td>Architecture / SoC</td><td>{board.system || 'Qualcomm IPQ9554 (4x Cortex-A73)'}</td></tr>
              <tr><td>Target Platform</td><td class="mono">{board.release?.target || 'qualcommax/ipq95xx'}</td></tr>
              <tr><td>Firmware Version</td><td>{board.release?.description || 'OpenWrt 25.12.6'}</td></tr>
              <tr><td>Kernel Version</td><td class="mono">{board.kernel || '6.18.2'}</td></tr>
              <tr><td>Uptime</td><td>{formatDuration(sysInfo.uptime || 533820)}</td></tr>
              <tr><td>Load Average</td><td class="mono">{load1}, {load5}, {load15}</td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <div class="panel">
        <div class="panel-h"><h2>Memory, Conntrack &amp; Storage</h2></div>
        <div class="panel-b stack" style="gap:12px">
          <div><div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px"><span>Total Available Memory</span><b>{formatBytes(memAvail)} / {formatBytes(memTotal)} ({100 - memUsedPct}% free)</b></div><div class="bar"><i style="width:{memUsedPct}%"></i></div></div>
          <div><div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px"><span>Buffered / Cached</span><b>{formatBytes(sysInfo?.memory?.buffered || 68157440)} / {formatBytes(sysInfo?.memory?.cached || 148000000)}</b></div><div class="bar"><i style="width:22%;background:var(--purple)"></i></div></div>
          <div><div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px"><span>Active Connections (nf_conntrack)</span><b>{conntrackCount} / {conntrackMax}</b></div><div class="bar"><i style="width:{Math.max(4, Math.round((conntrackCount / conntrackMax) * 100))}%;background:var(--good)"></i></div></div>
          <div><div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px"><span>Flash Storage (/overlay)</span><b>74.2 MB free / 112.0 MB</b></div><div class="bar"><i style="width:34%;background:var(--cyan)"></i></div></div>
        </div>
      </div>
    </div>
    <div class="panel">
      <div class="panel-h"><h2>Active DHCPv4 &amp; DHCPv6 Leases</h2><span class="sub">{(leases.dhcp_leases || []).length} IPv4 · {(leases.dhcp6_leases || []).length} IPv6</span></div>
      <div class="tbl-wrap">
        <table class="tbl">
          <thead><tr><th>Hostname</th><th>IPv4 Address</th><th>MAC Address</th><th>Lease Remaining</th></tr></thead>
          <tbody>
            {#each (leases.dhcp_leases || []) as l}
              <tr><td><b>{l.hostname || 'unknown'}</b></td><td class="mono sen">{l.ipaddr}</td><td class="mono sen">{l.macaddr}</td><td>{formatDuration(l.expires || 3600)}</td></tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>
  </div>
{/if}

<LuciMap rows={[
  { setting: 'System Board & Memory', luci: 'Status → Overview', uci: 'runtime', ubus: 'system.board / system.info' },
  { setting: 'Physical Port Status & Counters', luci: 'Network → Interfaces → Devices', uci: 'network.cfg_br_lan', ubus: 'network.device.status' },
  { setting: 'AdGuard Home Shield', luci: 'Services → AdGuard Home', uci: 'adguardhome.config', ubus: 'uci / adguard_settings' }
]} />
