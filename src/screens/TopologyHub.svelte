<script lang="ts">
  import { onMount } from 'svelte';
  import { clientsStore } from '../lib/telemetry';
  import { drawerDeviceMac, go } from '../lib/stores';
  import { call } from '../lib/ubus';
  import { formatBytes, formatMbps } from '../lib/validate';
  import Icon from '../components/Icon.svelte';
  import LuciMap from '../components/LuciMap.svelte';

  export let tab: string;

  let devStatus: Record<string, any> = {};
  let selected: 'router' | 'internet' | string = 'router';
  let expandedBand: '5' | '2.4' | 'wired' | null = '5';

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

  $: groups = [
    { band: '5' as const, label: '5 GHz Wi-Fi', stroke: 'var(--accent)', items: $clientsStore.filter((c) => !c.wired && c.band === '5') },
    { band: '2.4' as const, label: '2.4 GHz Wi-Fi', stroke: 'var(--warn)', items: $clientsStore.filter((c) => !c.wired && c.band === '2.4') },
    { band: 'wired' as const, label: 'Wired (DSA)', stroke: 'var(--good)', items: $clientsStore.filter((c) => c.wired) }
  ];

  $: expandedGroup = groups.find((g) => g.band === expandedBand) || null;
  $: expandedItems = expandedGroup?.items || [];
  $: selectedClient = $clientsStore.find((c) => c.mac === selected) || null;

  const VW = 760, RX = 380, HUB_Y = 310;
  function hubX(i: number) { return 160 + i * 220; }
  function devX(i: number, n: number) {
    if (n <= 1) return RX;
    const spread = Math.min(620, (n - 1) * 125);
    return RX - spread / 2 + (spread / (n - 1)) * i;
  }
</script>

{#if tab === 'map'}
  <div class="map-grid">
    <div class="panel">
      <div class="panel-h">
        <h2>Interactive Topology (Flux + UniFi)</h2>
        <span class="sub">Click any hub circle to expand clients · Click nodes to inspect</span>
      </div>
      <div class="panel-b" style="padding:10px 12px">
        <svg class="topo" viewBox="0 0 {VW} {expandedBand ? 500 : 390}" role="img" aria-label="Interactive network topology">
          <!-- Internet -> Router -->
          <line x1={RX} y1="86" x2={RX} y2="148" stroke="var(--muted)" stroke-width="2.5" stroke-linecap="round" opacity="0.65" />

          <!-- Router -> Band Hubs -->
          {#each groups as g, i}
            <path
              d={`M${RX},224 C${RX},262 ${hubX(i)},262 ${hubX(i)},${HUB_Y - 30}`}
              fill="none"
              stroke={g.stroke}
              stroke-width="2.6"
              stroke-linecap="round"
              opacity="0.72"
            />
          {/each}

          <!-- Expanded Band Hub -> Client Nodes -->
          {#if expandedGroup}
            {@const hx = hubX(groups.indexOf(expandedGroup))}
            {#each expandedItems as c, i}
              {@const dx = devX(i, expandedItems.length)}
              <path
                d={`M${hx},${HUB_Y + 30} C${hx},${HUB_Y + 85} ${dx},390 ${dx},424`}
                fill="none"
                stroke={expandedGroup.stroke}
                stroke-width="2"
                stroke-linecap="round"
                opacity="0.78"
              />
            {/each}
          {/if}

          <!-- Internet Cloud Node -->
          <g class="node" class:sel={selected === 'internet'} on:click={() => (selected = 'internet')} role="button" tabindex="0" on:keydown={(e) => e.key === 'Enter' && (selected = 'internet')}>
            <text x={RX} y="20" text-anchor="middle" font-size="12" font-weight="600">Excitel Fiber WAN</text>
            <circle class="nbg" cx={RX} cy="58" r="28" />
            <text x={RX} y="62" text-anchor="middle" font-size="11" font-weight="700" fill="var(--good)">ISP</text>
          </g>

          <!-- Router Gateway Node -->
          <g class="node" class:sel={selected === 'router'} on:click={() => (selected = 'router')} role="button" tabindex="0" on:keydown={(e) => e.key === 'Enter' && (selected = 'router')}>
            <circle class="nbg-router" cx={RX} cy="186" r="38" />
            <text x={RX} y="184" text-anchor="middle" font-size="12" font-weight="700" fill="var(--accent)">JIDU</text>
            <text x={RX} y="199" text-anchor="middle" font-size="10" fill="var(--muted)">AX6000</text>
            <text x={RX + 50} y="190" text-anchor="start" font-size="12.5" font-weight="700">192.168.2.1 · IPQ9554</text>
          </g>

          <!-- Band Hub Nodes -->
          {#each groups as g, i}
            <g
              class="node"
              class:sel={expandedBand === g.band}
              on:click={() => (expandedBand = expandedBand === g.band ? null : g.band)}
              role="button"
              tabindex="0"
              on:keydown={(e) => e.key === 'Enter' && (expandedBand = expandedBand === g.band ? null : g.band)}
            >
              <circle class="nbg hub" cx={hubX(i)} cy={HUB_Y} r="28" style="--band:{g.stroke}" />
              <text x={hubX(i)} y={HUB_Y + 6} text-anchor="middle" font-size="17" font-weight="700" fill={g.stroke}>{g.items.length}</text>
              <text x={hubX(i)} y={HUB_Y + 46} text-anchor="middle" font-size="12" font-weight="600">{g.label}</text>
            </g>
          {/each}

          <!-- Expanded Clients -->
          {#if expandedGroup}
            {#each expandedItems as c, i}
              {@const dx = devX(i, expandedItems.length)}
              <g
                class="node"
                class:sel={selected === c.mac}
                on:click={() => { selected = c.mac; }}
                role="button"
                tabindex="0"
                on:keydown={(e) => e.key === 'Enter' && (selected = c.mac)}
              >
                <circle class="nbg" cx={dx} cy="448" r="22" />
                <text x={dx} y="452" text-anchor="middle" font-size="10.5" font-weight="700" fill={expandedGroup.stroke}>
                  {(c.customName || c.host).slice(0, 4)}
                </text>
                <text x={dx} y="486" text-anchor="middle" font-size="10.5">{(c.customName || c.host).split(/[- ]/)[0]}</text>
              </g>
            {/each}
          {/if}
        </svg>

        <div style="display:flex;gap:16px;flex-wrap:wrap;padding:6px 10px 4px;font-size:12px;color:var(--muted)">
          <span>● 5 GHz ({groups[0].items.length})</span>
          <span>● 2.4 GHz ({groups[1].items.length})</span>
          <span>● Wired DSA ({groups[2].items.length})</span>
          <span style="margin-left:auto">{expandedBand ? 'Click hub to collapse' : 'Click any hub circle to expand clients'}</span>
        </div>
      </div>
    </div>

    <!-- Flux Side Inspector Panel -->
    <div class="panel">
      <div class="panel-h">
        <h2>{selected === 'router' ? 'This Router' : selected === 'internet' ? 'Internet (WAN)' : 'Selected Device'}</h2>
      </div>
      <div class="panel-b stack" style="gap:10px">
        {#if selected === 'router'}
          <div style="display:flex;align-items:center;gap:12px;padding-bottom:10px;border-bottom:1px solid var(--line-soft)">
            <span class="hcard-ic"><Icon name="router" size={20} /></span>
            <div><b>Jidu AX6000 (Model 6411)</b><div class="muted" style="font-size:12px">Qualcomm IPQ9554 · OpenWrt 25.12.6</div></div>
          </div>
          <div class="kv"><span class="l">LAN IP</span><span class="r mono sen">192.168.2.1/24</span></div>
          <div class="kv"><span class="l">WAN IP</span><span class="r mono sen">203.0.113.47</span></div>
          <div class="kv"><span class="l">DNS Shield</span><span class="r">AdGuard Home (DoH)</span></div>
          <div class="kv"><span class="l">Connected Clients</span><span class="r">{$clientsStore.length} online</span></div>
          <button type="button" class="btn primary sm" on:click={() => go('dashboard', 'luci-status')}>View LuCI System Status</button>
        {:else if selected === 'internet'}
          <div style="display:flex;align-items:center;gap:12px;padding-bottom:10px;border-bottom:1px solid var(--line-soft)">
            <span class="hcard-ic"><Icon name="cloud" size={20} /></span>
            <div><b>Excitel Broadband</b><div class="muted" style="font-size:12px">AS132215 · DHCP WAN</div></div>
          </div>
          <div class="kv"><span class="l">Public IP</span><span class="r mono sen">203.0.113.47</span></div>
          <div class="kv"><span class="l">Gateway</span><span class="r mono sen">203.0.113.1</span></div>
          <div class="kv"><span class="l">Avg Ping</span><span class="r">7.3 ms</span></div>
          <button type="button" class="btn primary sm" on:click={() => go('network', 'wan')}>Configure WAN &amp; Multi-WAN</button>
        {:else if selectedClient}
          <div style="display:flex;align-items:center;gap:12px;padding-bottom:10px;border-bottom:1px solid var(--line-soft)">
            <span class="hcard-ic"><Icon name={selectedClient.kind} size={20} /></span>
            <div><b>{selectedClient.customName || selectedClient.host}</b><div class="mono muted" style="font-size:11.5px">{selectedClient.mac}</div></div>
          </div>
          <div class="kv"><span class="l">IP Address</span><span class="r mono sen">{selectedClient.ip}</span></div>
          <div class="kv"><span class="l">Link</span><span class="r">{selectedClient.wired ? selectedClient.port : `${selectedClient.band} GHz · ${selectedClient.sig} dBm`}</span></div>
          <div class="kv"><span class="l">Download</span><span class="r mono">{formatMbps(selectedClient.downBps)}</span></div>
          <div class="kv"><span class="l">Upload</span><span class="r mono">{formatMbps(selectedClient.upBps)}</span></div>
          <button type="button" class="btn primary sm" on:click={() => drawerDeviceMac.set(selectedClient.mac)}>Open Full Lookout Inspector</button>
        {/if}
      </div>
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
  .map-grid { display: grid; grid-template-columns: 1fr 320px; gap: 16px; align-items: start; }
  .topo { width: 100%; height: auto; display: block; }
  .topo text { font-family: var(--font-body); fill: var(--ink-dim); }
  .topo .nbg { fill: var(--panel-2); stroke: var(--line); stroke-width: 1.6; transition: 0.15s; }
  .topo .nbg-router { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 2.5; transition: 0.15s; }
  .topo .nbg.hub { fill: var(--panel-2); stroke: var(--band, var(--line)); stroke-width: 2.5; }
  .node { cursor: pointer; }
  .node:hover .nbg, .node.sel .nbg, .node:hover .nbg-router, .node.sel .nbg-router { stroke: var(--accent); stroke-width: 3; }
  .kv { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 7px 0; border-bottom: 1px dashed var(--line-soft); font-size: 13px; }
  .kv:last-of-type { border-bottom: 0; }
  .kv .l { color: var(--muted); }
  .port-strip { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; }
  .port-card { padding: 14px; border-radius: 12px; border: 1px solid var(--line); background: var(--panel-2); }
  @media (max-width: 1040px) { .map-grid { grid-template-columns: 1fr; } }
</style>
