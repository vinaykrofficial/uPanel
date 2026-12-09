<script lang="ts">
  import { clientsStore, toggleClientBlock, LIVE_FLOWS } from '../lib/telemetry';
  import { drawerDeviceMac } from '../lib/stores';
  import { formatBytes, formatDuration, formatMbps } from '../lib/validate';
  import { uciAdd } from '../lib/ubus';
  import { refreshChanges } from '../lib/unsaved';
  import { toast } from '../lib/toast';
  import Icon from '../components/Icon.svelte';
  import LuciMap from '../components/LuciMap.svelte';

  export let tab: string;

  let search = '';
  let filter: 'all' | '5g' | '24g' | 'wired' | 'blocked' = 'all';
  let flowSearch = '';
  let protoFilter = 'ALL';

  $: filteredClients = $clientsStore.filter((c) => {
    if (filter === '5g' && (c.wired || c.band !== '5')) return false;
    if (filter === '24g' && (c.wired || c.band !== '2.4')) return false;
    if (filter === 'wired' && !c.wired) return false;
    if (filter === 'blocked' && !c.blocked) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (c.customName || c.host).toLowerCase().includes(q) ||
      c.ip.includes(q) ||
      c.mac.toLowerCase().includes(q) ||
      c.vendor.toLowerCase().includes(q)
    );
  });

  $: filteredFlows = LIVE_FLOWS.filter((f) => {
    if (protoFilter !== 'ALL' && f.proto !== protoFilter) return false;
    const q = flowSearch.trim().toLowerCase();
    if (!q) return true;
    return f.host.toLowerCase().includes(q) || f.dstIp.includes(q) || f.app.toLowerCase().includes(q);
  });

  function signalBars(sig?: number): number {
    if (sig == null) return 4;
    if (sig >= -55) return 4;
    if (sig >= -65) return 3;
    if (sig >= -75) return 2;
    return 1;
  }

  async function makeStaticLease(c: typeof $clientsStore[number]) {
    await uciAdd('dhcp', 'host', undefined, {
      name: c.customName || c.host,
      mac: c.mac,
      ip: c.ip,
      leasetime: '12h',
      dns: '1'
    });
    await refreshChanges();
    toast(`Staged static DHCP lease for ${c.customName || c.host} (${c.ip})`, 'good');
  }
</script>

{#if tab === 'devices'}
  <div class="stack">
    <div class="panel">
      <div class="panel-h">
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
          <input
            type="text"
            bind:value={search}
            placeholder="Search hostname, IP, MAC, vendor…"
            style="width:250px;padding:7px 11px;border-radius:10px;border:1px solid var(--line);background:var(--bg)"
          />
          <div class="seg">
            <button type="button" class:active={filter === 'all'} on:click={() => (filter = 'all')}>All ({$clientsStore.length})</button>
            <button type="button" class:active={filter === '5g'} on:click={() => (filter = '5g')}>5 GHz</button>
            <button type="button" class:active={filter === '24g'} on:click={() => (filter = '24g')}>2.4 GHz</button>
            <button type="button" class:active={filter === 'wired'} on:click={() => (filter = 'wired')}>Wired</button>
            <button type="button" class:active={filter === 'blocked'} on:click={() => (filter = 'blocked')}>Blocked</button>
          </div>
        </div>
        <span class="sub">Click any row for Path Trace, DNS &amp; .pcap</span>
      </div>

      <div class="tbl-wrap">
        <table class="tbl">
          <thead>
            <tr>
              <th>Client</th>
              <th>IP Address</th>
              <th>Link / Band</th>
              <th>Signal</th>
              <th>Throughput</th>
              <th>Total Usage</th>
              <th>Uptime</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {#each filteredClients as c}
              <tr style="cursor:pointer" on:click={() => drawerDeviceMac.set(c.mac)}>
                <td>
                  <div class="cname">
                    <span class="mi"><Icon name={c.kind} size={17} /></span>
                    <div>
                      <b>{c.customName || c.host}</b>
                      {#if c.isYou}<span class="tag purple" style="margin-left:5px">You</span>{/if}
                      {#if c.blocked}<span class="tag crit" style="margin-left:5px">Blocked</span>{/if}
                      <small class="mono sen">{c.mac} · {c.vendor}</small>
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
                <td>{formatDuration(c.uptimeSec)}</td>
                <td on:click|stopPropagation>
                  <div style="display:flex;gap:6px">
                    <button type="button" class="btn sm" on:click={() => makeStaticLease(c)}>Pin IP</button>
                    <button
                      type="button"
                      class="btn sm {c.blocked ? 'good' : 'danger'}"
                      on:click={() => toggleClientBlock(c.mac)}
                    >
                      {c.blocked ? 'Unblock' : 'Pause'}
                    </button>
                  </div>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>
  </div>
{:else}
  <div class="stack">
    <div class="panel">
      <div class="panel-h">
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          <input
            type="text"
            bind:value={flowSearch}
            placeholder="Filter flows by host, IP, or app…"
            style="width:240px;padding:7px 11px;border-radius:10px;border:1px solid var(--line);background:var(--bg)"
          />
          <div class="seg">
            {#each ['ALL', 'TCP', 'UDP'] as p}
              <button type="button" class:active={protoFilter === p} on:click={() => (protoFilter = p)}>{p}</button>
            {/each}
          </div>
        </div>
        <span class="sub">Status → Realtime Connections (nf_conntrack)</span>
      </div>
      <div class="tbl-wrap">
        <table class="tbl">
          <thead><tr><th>Proto</th><th>Source Client</th><th>Destination</th><th>Application</th><th>Bytes</th><th>State</th></tr></thead>
          <tbody>
            {#each filteredFlows as f}
              <tr>
                <td><span class="tag accent">{f.proto}</span></td>
                <td><b>{f.host}</b><div class="mono dim sen">{f.srcIp}:{f.srcPort}</div></td>
                <td class="mono sen">{f.dstIp}:{f.dstPort}</td>
                <td><span class="tag">{f.app}</span></td>
                <td>{formatBytes(f.bytes)}</td>
                <td><span class="tag good">{f.state}</span></td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>
  </div>
{/if}

<LuciMap rows={[
  { setting: 'Connected Stations & Kick', luci: 'Status → Overview → Associated Stations', uci: 'runtime', ubus: 'iwinfo.assoclist / hostapd.*.del_client' },
  { setting: 'Static DHCP Reservations', luci: 'Network → DHCP and DNS → Static Leases', uci: 'dhcp.@host[*]', ubus: 'uci add dhcp host' },
  { setting: 'Realtime Connections', luci: 'Status → Realtime Graphs → Connections', uci: '/proc/net/nf_conntrack', ubus: 'luci.getRealtimeStats' }
]} />
