<script lang="ts">
  import { onMount } from 'svelte';
  import {
    clientsStore, trafficSeries, GEO_COUNTRIES, GEO_ORGS, OUTAGES_30D
  } from '../lib/telemetry';
  import { call, uciGet, uciSet } from '../lib/ubus';
  import { refreshChanges } from '../lib/unsaved';
  import { drawerDeviceMac, go } from '../lib/stores';
  import { formatBytes, formatDuration, formatMbps } from '../lib/validate';
  import { toast } from '../lib/toast';
  import LuciMap from '../components/LuciMap.svelte';

  export let tab: string;

  let board: any = {};
  let sysInfo: any = {};
  let leases: any = { dhcp_leases: [], dhcp6_leases: [] };
  let adguard: any = { protection: '1', filtering: '1', querylog: '1' };
  let conntrackCount = 1248;
  let conntrackMax = 65536;
  let cpuTempC = 51.4;
  let timeframe: '1h' | '24h' | '7d' | '30d' = '1h';

  async function load() {
    try {
      const [b, s, l, ag, ct, ctm, tmp] = await Promise.all([
        call('system', 'board'),
        call('system', 'info'),
        call('luci-rpc', 'getDHCPLeases'),
        uciGet('adguardhome', 'config'),
        call('file', 'read', { path: '/proc/sys/net/netfilter/nf_conntrack_count' }).catch(() => ({ data: '1248' })),
        call('file', 'read', { path: '/proc/sys/net/netfilter/nf_conntrack_max' }).catch(() => ({ data: '65536' })),
        call('file', 'read', { path: '/sys/class/thermal/thermal_zone0/temp' }).catch(() => ({ data: '51400' }))
      ]);
      board = b || {};
      sysInfo = s || {};
      leases = l || { dhcp_leases: [], dhcp6_leases: [] };
      adguard = ag || {};
      conntrackCount = Number(String(ct?.data || '1248').trim()) || 1248;
      conntrackMax = Number(String(ctm?.data || '65536').trim()) || 65536;
      const tVal = Number(String(tmp?.data || '51400').trim());
      cpuTempC = tVal > 1000 ? Number((tVal / 1000).toFixed(1)) : tVal || 51.4;
    } catch { /* ignore */ }
  }

  onMount(load);

  $: totalDown = $clientsStore.reduce((a, c) => a + c.downBps, 0);
  $: totalUp = $clientsStore.reduce((a, c) => a + c.upBps, 0);
  $: onlineCount = $clientsStore.filter((c) => !c.blocked).length;
  $: memTotal = sysInfo?.memory?.total || 1073741824;
  $: memAvail = sysInfo?.memory?.available || 671088640;
  $: memUsedPct = Math.round(((memTotal - memAvail) / memTotal) * 100);
  $: load1 = sysInfo?.load ? (sysInfo.load[0] / 65536).toFixed(2) : '0.32';
  $: load5 = sysInfo?.load ? (sysInfo.load[1] / 65536).toFixed(2) : '0.28';
  $: load15 = sysInfo?.load ? (sysInfo.load[2] / 65536).toFixed(2) : '0.24';

  $: rxPath = (() => {
    const pts = $trafficSeries;
    const maxV = Math.max(100, ...pts.map((p) => p.rx));
    return pts.map((p, i) => `${(i / Math.max(1, pts.length - 1)) * 600},${120 - (p.rx / maxV) * 105}`).join(' ');
  })();
  $: txPath = (() => {
    const pts = $trafficSeries;
    const maxV = Math.max(100, ...pts.map((p) => p.rx));
    return pts.map((p, i) => `${(i / Math.max(1, pts.length - 1)) * 600},${120 - (p.tx / maxV) * 105}`).join(' ');
  })();

  async function toggleAdguard() {
    const next = adguard.protection === '1' ? '0' : '1';
    adguard = { ...adguard, protection: next };
    await uciSet('adguardhome', 'config', { protection: next });
    await refreshChanges();
    toast(`AdGuard Home Protection ${next === '1' ? 'enabled (staged)' : 'paused (staged)'}`, 'info');
  }

  const days30 = Array.from({ length: 30 }, (_, i) => ({
    day: i + 1,
    uptime: i === 24 || i === 17 ? 99.4 : i === 6 ? 98.9 : 100,
    lat: 6.8 + ((i * 7) % 5) * 0.6
  }));
</script>

{#if tab === 'overview'}
  <div class="stack">
    <div class="grid-4">
      <div class="kpi">
        <div class="k-lbl">WAN Throughput</div>
        <div class="k-val accent">↓ {formatMbps(totalDown)}</div>
        <div class="k-sub">↑ {formatMbps(totalUp)} · Excitel Fiber</div>
      </div>
      <div class="kpi">
        <div class="k-lbl">Connected Clients</div>
        <div class="k-val">{onlineCount} <span class="muted" style="font-size:14px">/ {$clientsStore.length}</span></div>
        <div class="k-sub">{$clientsStore.filter((c) => c.wired).length} wired · {$clientsStore.filter((c) => !c.wired).length} Wi-Fi</div>
      </div>
      <div class="kpi">
        <div class="k-lbl">Router Health</div>
        <div class="k-val good">{cpuTempC}°C <span class="muted" style="font-size:14px">Load {load1}</span></div>
        <div class="k-sub">RAM {memUsedPct}% · Conntrack {conntrackCount}/{conntrackMax}</div>
      </div>
      <div class="kpi">
        <div class="k-lbl">AdGuard DNS Shield</div>
        <div class="k-val" style="display:flex;align-items:center;justify-content:space-between">
          <span>24.8%</span>
          <button type="button" class="switch" class:on={adguard.protection === '1'} aria-label="Toggle AdGuard Home" on:click={toggleAdguard}></button>
        </div>
        <div class="k-sub">14,820 blocked today · Cloudflare DoH</div>
      </div>
    </div>

    <div class="grid-2">
      <div class="panel">
        <div class="panel-h">
          <h2>Live Throughput &amp; History</h2>
          <div class="seg">
            {#each ['1h', '24h', '7d', '30d'] as tf}
              <button type="button" class:active={timeframe === tf} on:click={() => (timeframe = tf as any)}>{tf}</button>
            {/each}
          </div>
        </div>
        <div class="panel-b">
          <svg viewBox="0 0 600 130" style="width:100%;height:150px;display:block">
            <line x1="0" y1="30" x2="600" y2="30" stroke="var(--line)" stroke-dasharray="3 3" />
            <line x1="0" y1="75" x2="600" y2="75" stroke="var(--line)" stroke-dasharray="3 3" />
            <line x1="0" y1="120" x2="600" y2="120" stroke="var(--line)" />
            <polyline fill="none" stroke="var(--accent)" stroke-width="2.4" points={rxPath} />
            <polyline fill="none" stroke="var(--purple)" stroke-width="2" points={txPath} />
          </svg>
          <div style="display:flex;justify-content:space-between;font-size:12px;margin-top:8px">
            <span><span class="tag accent">↓ Download (WAN)</span> <span class="tag purple">↑ Upload (WAN)</span></span>
            <span class="muted">Window: {timeframe} · CAKE SQM Active</span>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-h">
          <h2>JIDU AX6000 Wi-Fi Radios &amp; Health</h2>
          <button type="button" class="btn sm" on:click={() => go('wifi', 'ssids')}>Configure Wi-Fi</button>
        </div>
        <div class="panel-b stack" style="gap:10px">
          <div class="check-row">
            <div class="meta">
              <b>5 GHz · JIDU-AX6000-5G <span class="tag good">UP</span></b>
              <small>phy0-ap0 · Channel 36 (160 MHz HE160) · 24 dBm · 5 clients</small>
            </div>
            <span class="tag accent">802.11r/k/v</span>
          </div>
          <div class="check-row">
            <div class="meta">
              <b>2.4 GHz · JIDU-AX6000-2.4G <span class="tag good">UP</span></b>
              <small>phy1-ap0 · Channel 6 (40 MHz HE40) · 20 dBm · IoT isolated VIF</small>
            </div>
            <span class="tag">WPA3-SAE</span>
          </div>
          <div class="check-row">
            <div class="meta">
              <b>Wi-Fi Health Score: 96 / 100</b>
              <small>Low interference · Average retry rate 1.6% · 0 DFS radar events</small>
            </div>
            <button type="button" class="btn sm" on:click={() => go('wifi', 'scanner')}>Scan Channels</button>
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
            <tr><th>Device</th><th>IP / MAC</th><th>Connection</th><th>Down / Up</th><th>Total Today</th><th>Top App</th></tr>
          </thead>
          <tbody>
            {#each $clientsStore.slice(0, 6) as c}
              <tr style="cursor:pointer" on:click={() => drawerDeviceMac.set(c.mac)}>
                <td>
                  <b>{c.customName || c.host}</b>
                  {#if c.isYou}<span class="tag purple" style="margin-left:6px">You</span>{/if}
                </td>
                <td class="mono sen">{c.ip}<br><span class="dim">{c.mac}</span></td>
                <td><span class="tag {c.wired ? 'good' : 'accent'}">{c.wired ? c.port : `${c.band} GHz (${c.sig} dBm)`}</span></td>
                <td class="mono">↓ {formatMbps(c.downBps)}<br>↑ {formatMbps(c.upBps)}</td>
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
    <div class="grid-3">
      <div class="kpi">
        <div class="k-lbl">30-Day Reliability</div>
        <div class="k-val good">99.94%</div>
        <div class="k-sub">3 minor ISP events · 6m 34s total downtime</div>
      </div>
      <div class="kpi">
        <div class="k-lbl">Evening Latency Avg</div>
        <div class="k-val">7.4 ms</div>
        <div class="k-sub">Peak 19:00–23:00 IST · 0.0% packet loss</div>
      </div>
      <div class="kpi">
        <div class="k-lbl">30-Day Data Volume</div>
        <div class="k-val">1.84 TB</div>
        <div class="k-sub">↓ 1.52 TB Download · ↑ 320 GB Upload</div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-h"><h2>30-Day Uptime &amp; Latency Strip</h2><span class="sub">Lookout JIDU Insights</span></div>
      <div class="panel-b">
        <div style="display:grid;grid-template-columns:repeat(30,1fr);gap:4px;align-items:end;height:74px">
          {#each days30 as d}
            <div
              title="Day {d.day}: {d.uptime}% uptime · {d.lat.toFixed(1)} ms avg"
              style="height:{Math.round(d.uptime * 0.68)}px;border-radius:4px;background:{d.uptime === 100 ? 'var(--good)' : 'var(--warn)'};opacity:0.9"
            ></div>
          {/each}
        </div>
        <div class="muted" style="display:flex;justify-content:space-between;font-size:11.5px;margin-top:8px">
          <span>30 days ago</span><span>Today (100% healthy)</span>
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
              <tr>
                <td class="mono">{o.time}</td>
                <td><span class="tag warn">{o.duration}</span></td>
                <td>{o.cause}</td>
                <td class="mono sen">{o.wanIp}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>
  </div>
{:else if tab === 'geomap'}
  <div class="stack">
    <div class="grid-2">
      <div class="panel">
        <div class="panel-h"><h2>Where Your Data Goes — Domestic vs International</h2><span class="sub">GeoIP + ASN Telemetry</span></div>
        <div class="panel-b">
          <svg viewBox="0 0 560 220" style="width:100%;height:210px;background:var(--panel-2);border-radius:10px;display:block">
            <rect width="560" height="220" fill="none" />
            <!-- Simplified schematic world arcs centered on India -->
            <circle cx="355" cy="112" r="7" fill="var(--good)" />
            <text x="355" y="132" text-anchor="middle" fill="var(--ink)" font-size="11" font-weight="600">India (62.4%)</text>
            <path d="M355 112 Q395 140 420 148" fill="none" stroke="var(--accent)" stroke-width="2.2" />
            <circle cx="420" cy="148" r="5" fill="var(--accent)" />
            <text x="430" y="152" fill="var(--muted)" font-size="10.5">SG 16.1%</text>
            <path d="M355 112 Q220 45 125 92" fill="none" stroke="var(--purple)" stroke-width="2" />
            <circle cx="125" cy="92" r="5" fill="var(--purple)" />
            <text x="125" y="112" text-anchor="middle" fill="var(--muted)" font-size="10.5">US 13.1%</text>
            <path d="M355 112 Q310 62 272 72" fill="none" stroke="var(--cyan)" stroke-width="1.8" />
            <circle cx="272" cy="72" r="4.5" fill="var(--cyan)" />
            <text x="272" y="60" text-anchor="middle" fill="var(--muted)" font-size="10.5">EU 6.8%</text>
            <path d="M355 112 Q425 78 468 92" fill="none" stroke="var(--warn)" stroke-width="1.6" />
            <circle cx="468" cy="92" r="4" fill="var(--warn)" />
            <text x="468" y="80" text-anchor="middle" fill="var(--muted)" font-size="10.5">JP 1.6%</text>
          </svg>
        </div>
      </div>

      <div class="panel">
        <div class="panel-h"><h2>Top Network Owners &amp; CDNs</h2></div>
        <div class="tbl-wrap">
          <table class="tbl">
            <thead><tr><th>Network Owner</th><th>ASN</th><th>Category</th><th>Share</th></tr></thead>
            <tbody>
              {#each GEO_ORGS as o}
                <tr>
                  <td><b>{o.org}</b></td>
                  <td class="mono dim">{o.asn}</td>
                  <td><span class="tag">{o.category}</span></td>
                  <td><b>{o.pct}%</b> <span class="muted">({formatBytes(o.bytes)})</span></td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-h"><h2>Destination Countries &amp; Live Probe Latency</h2></div>
      <div class="tbl-wrap">
        <table class="tbl">
          <thead><tr><th>Country</th><th>Traffic Share</th><th>Volume</th><th>Active Flows</th><th>Probe RTT</th></tr></thead>
          <tbody>
            {#each GEO_COUNTRIES as g}
              <tr>
                <td><b>{g.name}</b> <span class="tag">{g.code}</span></td>
                <td style="width:220px"><div class="bar"><i style="width:{g.pct}%"></i></div></td>
                <td>{formatBytes(g.bytes)} ({g.pct}%)</td>
                <td class="mono">{g.flows}</td>
                <td><span class="tag {g.latMs < 50 ? 'good' : 'accent'}">{g.latMs} ms</span></td>
              </tr>
            {/each}
          </tbody>
        </table>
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
          <div>
            <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px">
              <span>Total Available Memory</span>
              <b>{formatBytes(memAvail)} / {formatBytes(memTotal)} ({100 - memUsedPct}% free)</b>
            </div>
            <div class="bar"><i style="width:{memUsedPct}%"></i></div>
          </div>
          <div>
            <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px">
              <span>Buffered / Cached</span>
              <b>{formatBytes(sysInfo?.memory?.buffered || 68157440)} / {formatBytes(sysInfo?.memory?.cached || 148000000)}</b>
            </div>
            <div class="bar"><i style="width:22%;background:var(--purple)"></i></div>
          </div>
          <div>
            <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px">
              <span>Active Connections (nf_conntrack)</span>
              <b>{conntrackCount} / {conntrackMax} ({((conntrackCount / conntrackMax) * 100).toFixed(1)}%)</b>
            </div>
            <div class="bar"><i style="width:{Math.max(4, Math.round((conntrackCount / conntrackMax) * 100))}%;background:var(--good)"></i></div>
          </div>
          <div>
            <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px">
              <span>Flash Storage (/overlay)</span>
              <b>74.2 MB free / 112.0 MB</b>
            </div>
            <div class="bar"><i style="width:34%;background:var(--cyan)"></i></div>
          </div>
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
              <tr>
                <td><b>{l.hostname || 'unknown'}</b></td>
                <td class="mono sen">{l.ipaddr}</td>
                <td class="mono sen">{l.macaddr}</td>
                <td>{formatDuration(l.expires || 3600)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>
  </div>
{/if}

<LuciMap rows={[
  { setting: 'System Board & Memory', luci: 'Status → Overview', uci: 'runtime', ubus: 'system.board / system.info' },
  { setting: 'DHCPv4 / DHCPv6 Leases', luci: 'Status → Overview', uci: '/tmp/dhcp.leases', ubus: 'luci-rpc.getDHCPLeases' },
  { setting: 'AdGuard Home Shield', luci: 'Services → AdGuard Home', uci: 'adguardhome.config', ubus: 'uci / adguard_settings' }
]} />
