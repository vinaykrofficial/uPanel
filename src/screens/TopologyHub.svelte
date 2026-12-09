<script lang="ts">
  import { onMount } from 'svelte';
  import { clientsStore } from '../lib/telemetry';
  import { drawerDeviceMac, go } from '../lib/stores';
  import { call } from '../lib/ubus';
  import { formatBytes, formatMbps } from '../lib/validate';
  import LuciMap from '../components/LuciMap.svelte';

  export let tab: string;

  let devStatus: Record<string, any> = {};
  onMount(async () => {
    try {
      devStatus = await call('network.device', 'status');
    } catch { /* ignore */ }
  });

  const ports = [
    { id: 'wan', label: 'WAN (1GbE)', role: 'wan', vlan: 'Untagged', link: '1000F' },
    { id: 'lan1', label: 'LAN 1 (1GbE)', role: 'lan', vlan: 'VLAN 1 (U*)', link: '1000F' },
    { id: 'lan2', label: 'LAN 2 (2.5GbE)', role: 'lan', vlan: 'VLAN 1 (U*)', link: '2500F' },
    { id: 'lan3', label: 'LAN 3 (1GbE)', role: 'lan', vlan: 'VLAN 1 (U*)', link: '1000F' },
    { id: 'lan4', label: 'LAN 4 (1GbE)', role: 'lan', vlan: 'VLAN 1 (U*), 20 (T)', link: '1000F' }
  ];

  $: wiredClients = $clientsStore.filter((c) => c.wired);
  $: wifi5Clients = $clientsStore.filter((c) => !c.wired && c.band === '5');
  $: wifi24Clients = $clientsStore.filter((c) => !c.wired && c.band === '2.4');
</script>

{#if tab === 'map'}
  <div class="stack">
    <div class="panel">
      <div class="panel-h">
        <h2>Interactive UniFi-Style Topology</h2>
        <span class="sub">Click any client node to inspect live traffic &amp; path trace</span>
      </div>
      <div class="panel-b">
        <div class="topo-flow">
          <div class="topo-tier">
            <div class="topo-node isp">
              <span class="tag good">ISP ONLINE</span>
              <b>Excitel Fiber</b>
              <small class="sen">203.0.113.47 · 7.3 ms</small>
            </div>
          </div>

          <div class="topo-wire"></div>

          <div class="topo-tier">
            <div class="topo-node gw">
              <span class="tag accent">GATEWAY</span>
              <b>Jidu AX6000 (Model 6411)</b>
              <small class="sen">192.168.2.1 · IPQ9554 · br-lan</small>
            </div>
          </div>

          <div class="topo-branches">
            <div class="topo-branch">
              <div class="topo-node radio">
                <b>5 GHz Radio (phy0-ap0)</b>
                <small>Ch 36 · HE160 · {wifi5Clients.length} clients</small>
              </div>
              <div class="topo-clients">
                {#each wifi5Clients as c}
                  <button type="button" class="client-chip" on:click={() => drawerDeviceMac.set(c.mac)}>
                    <span class="dot-sm" class:blk={c.blocked}></span>
                    <span>{c.customName || c.host}</span>
                    <small class="muted">{c.sig} dBm · {formatMbps(c.downBps)}</small>
                  </button>
                {/each}
              </div>
            </div>

            <div class="topo-branch">
              <div class="topo-node radio">
                <b>2.4 GHz Radio (phy1-ap0/ap1)</b>
                <small>Ch 6 · HE40 · {wifi24Clients.length} clients</small>
              </div>
              <div class="topo-clients">
                {#each wifi24Clients as c}
                  <button type="button" class="client-chip" on:click={() => drawerDeviceMac.set(c.mac)}>
                    <span class="dot-sm" class:blk={c.blocked}></span>
                    <span>{c.customName || c.host}</span>
                    <small class="muted">{c.sig} dBm · {formatMbps(c.downBps)}</small>
                  </button>
                {/each}
              </div>
            </div>

            <div class="topo-branch">
              <div class="topo-node radio">
                <b>Wired Switch (DSA br-lan)</b>
                <small>1GbE / 2.5GbE · {wiredClients.length} clients</small>
              </div>
              <div class="topo-clients">
                {#each wiredClients as c}
                  <button type="button" class="client-chip" on:click={() => drawerDeviceMac.set(c.mac)}>
                    <span class="dot-sm" class:blk={c.blocked}></span>
                    <span>{c.customName || c.host}</span>
                    <small class="muted">{c.port} · {formatMbps(c.downBps)}</small>
                  </button>
                {/each}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
{:else}
  <div class="stack">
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
  </div>
{/if}

<LuciMap rows={[
  { setting: 'Physical Port Status & Counters', luci: 'Network → Interfaces → Devices', uci: 'network.cfg_br_lan', ubus: 'network.device.status' },
  { setting: 'DSA Bridge VLAN Filtering', luci: 'Network → Interfaces → Devices → Bridge VLAN filtering', uci: 'network.@bridge-vlan[*]', ubus: 'uci get network' }
]} />

<style>
  .topo-flow { display: grid; gap: 14px; justify-items: center; }
  .topo-tier { display: flex; justify-content: center; }
  .topo-wire { width: 2px; height: 22px; background: var(--line-strong); }
  .topo-node {
    padding: 12px 18px;
    border-radius: 12px;
    border: 1px solid var(--line-strong);
    background: var(--panel-2);
    text-align: center;
    display: grid;
    gap: 3px;
    min-width: 220px;
  }
  .topo-node.gw { border-color: var(--accent); background: var(--accent-soft); }
  .topo-branches {
    width: 100%;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 14px;
    padding-top: 8px;
    border-top: 2px solid var(--line);
  }
  .topo-branch { display: grid; gap: 10px; align-content: start; }
  .topo-clients { display: grid; gap: 7px; }
  .client-chip {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 10px;
    border-radius: 9px;
    border: 1px solid var(--line);
    background: var(--panel);
    cursor: pointer;
    text-align: left;
    font-size: 12.5px;
  }
  .client-chip:hover { border-color: var(--accent); background: var(--hover-bg); }
  .client-chip small { margin-left: auto; }
  .dot-sm { width: 7px; height: 7px; border-radius: 50%; background: var(--good); flex: none; }
  .dot-sm.blk { background: var(--crit); }
  .port-strip { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; }
  .port-card {
    padding: 13px;
    border-radius: 10px;
    border: 1px solid var(--line);
    background: var(--panel-2);
  }
  @media (max-width: 900px) {
    .topo-branches { grid-template-columns: 1fr; }
  }
</style>
