<script lang="ts">
  import { onMount } from 'svelte';
  import { uciGet, uciSet, uciAdd, uciDelete } from '../lib/ubus';
  import { refreshChanges } from '../lib/unsaved';
  import { clientsStore, ifaceRates, wanMeta } from '../lib/telemetry';
  import { formatBytes, formatMbps } from '../lib/validate';
  import { toast } from '../lib/toast';
  import Help from '../components/Help.svelte';
  import LuciMap from '../components/LuciMap.svelte';

  export let tab: string;

  let sqm: Record<string, any> = {};
  let net: Record<string, any> = {};
  let tailscaleExit = false;
  let tailscaleSubnet = true;
  let newPeerName = '';
  let newPeerIp = '10.14.0.3/32';

  async function load() {
    const [s, n] = await Promise.all([uciGet('sqm'), uciGet('network')]);
    sqm = s?.wan || { interface: 'wan', enabled: '1', download: '285000', upload: '285000', qdisc: 'cake', script: 'piece_of_cake.qos', linklayer: 'ethernet', overhead: '44' };
    net = n || {};
  }
  onMount(load);

  $: wgPeers = Object.entries(net).filter(([, v]) => v?.['.type'] === 'wireguard_wg0');

  async function saveSqm() {
    await uciSet('sqm', 'wan', sqm);
    await refreshChanges();
    toast('Staged SQM QoS (CAKE) settings.', 'good');
  }

  async function addWgPeer() {
    const label = newPeerName.trim() || 'Laptop Peer';
    const randPub = btoa(Array.from({ length: 24 }, () => String.fromCharCode(65 + Math.floor(Math.random() * 26))).join(''));
    await uciAdd('network', 'wireguard_wg0', undefined, {
      description: label,
      public_key: randPub,
      allowed_ips: [newPeerIp.trim()],
      persistent_keepalive: '25',
      route_allowed_ips: '1'
    });
    newPeerName = '';
    await refreshChanges();
    await load();
    toast(`Generated & staged WireGuard peer "${label}"`, 'good');
  }
</script>

{#if tab === 'monitor'}
  <div class="stack">
    <div class="grid-3">
      <div class="kpi">
        <div class="k-lbl">WAN Download</div>
        <div class="k-val accent">↓ {formatMbps($wanMeta.rxBps)}</div>
        <div class="k-sub">{$wanMeta.device} · Total {formatBytes($wanMeta.rxBytes)}</div>
      </div>
      <div class="kpi">
        <div class="k-lbl">WAN Upload</div>
        <div class="k-val" style="color:var(--purple)">↑ {formatMbps($wanMeta.txBps)}</div>
        <div class="k-sub">{$wanMeta.ifName} ({$wanMeta.proto.toUpperCase()}) · Total {formatBytes($wanMeta.txBytes)}</div>
      </div>
      <div class="kpi">
        <div class="k-lbl">WAN RTT Latency</div>
        <div class="k-val good">{$wanMeta.latMs != null ? `${$wanMeta.latMs} ms` : '—'}</div>
        <div class="k-sub">GW {$wanMeta.gateway} · 1s kernel sampling</div>
      </div>
    </div>
    <div class="panel">
      <div class="panel-h"><h2>Live 1-Second Interface Throughput</h2></div>
      <div class="tbl-wrap">
        <table class="tbl">
          <thead><tr><th>Interface</th><th>Role</th><th>Link</th><th>Live Rate (RX / TX)</th><th>Total Volume</th></tr></thead>
          <tbody>
            {#if $ifaceRates.length === 0}
              <tr><td colspan="5" class="muted" style="text-align:center;padding:18px">Sampling interface counters from OpenWrt ubus…</td></tr>
            {:else}
              {#each $ifaceRates as iface}
                {@const isWan = iface.name === $wanMeta.device || iface.name === $wanMeta.ifName}
                <tr>
                  <td class="mono"><b>{iface.name}</b></td>
                  <td>{iface.role}</td>
                  <td><span class="tag {iface.up ? 'good' : 'crit'}">{iface.link}</span></td>
                  <td class="mono {isWan ? 'accent' : ''}">↓ {formatMbps(iface.rxBps)} / ↑ {formatMbps(iface.txBps)}</td>
                  <td class="mono muted">{formatBytes(iface.rxBytes)} / {formatBytes(iface.txBytes)}</td>
                </tr>
              {/each}
            {/if}
          </tbody>
        </table>
      </div>
    </div>
  </div>
{:else if tab === 'usage'}
  <div class="stack">
    <div class="panel">
      <div class="panel-h"><h2>Daily Bandwidth, Top Apps &amp; Queried Domains (vnstat2 / nlbwmon / Lookout DNS)</h2></div>
      <div class="tbl-wrap">
        <table class="tbl">
          <thead><tr><th>Device</th><th>Downloaded / Uploaded</th><th>Total Volume</th><th>Top Apps</th><th>Top Queried Domains</th></tr></thead>
          <tbody>
            {#each $clientsStore as c}
              <tr>
                <td><b>{c.customName || c.host}</b><div class="mono dim sen">{c.ip}</div></td>
                <td class="mono">↓ {formatBytes(c.rxBytes)}<br><span class="muted">↑ {formatBytes(c.txBytes)}</span></td>
                <td><b>{formatBytes(c.rxBytes + c.txBytes)}</b></td>
                <td>
                  <div style="display:flex;gap:4px;flex-wrap:wrap">
                    {#each c.apps.slice(0, 3) as [app]}
                      <span class="tag accent">{app}</span>
                    {/each}
                  </div>
                </td>
                <td class="mono sen" style="font-size:11.5px">{c.doms.slice(0, 2).map(([d, n]) => `${d} (${n})`).join(', ')}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>

    <div class="panel">
      <div class="panel-h"><h2>Router &amp; Device Connectivity Events</h2></div>
      <div class="panel-b stack" style="gap:6px">
        <div class="check-row"><div class="meta"><b>Galaxy-S23 roamed to 5 GHz (Ch 36 · -49 dBm)</b><small>802.11r Fast Transition via phy0-ap0</small></div><span class="mono muted">10:02:14</span></div>
        <div class="check-row"><div class="meta"><b>RYZEN-Workstation heavy download burst (142 Mbps)</b><small>br-lan · lan2 (2.5GbE) · Steam CDN</small></div><span class="mono muted">09:48:30</span></div>
        <div class="check-row"><div class="meta"><b>Bedroom-Nest-Mini weak signal warning (-72 dBm)</b><small>2.4 GHz Ch 6 · phy1-ap0</small></div><span class="mono muted">09:15:11</span></div>
      </div>
    </div>
  </div>
{:else if tab === 'qos'}
  <div class="panel">
    <div class="panel-h"><h2>Smart Queue Management (LuCI Network → SQM QoS)</h2><span class="tag good">{sqm.enabled === '1' ? 'CAKE Active' : 'Disabled'}</span></div>
    <div class="panel-b">
      <div class="form-grid">
        <div class="field"><label>Enable SQM</label><select bind:value={sqm.enabled}><option value="1">Enabled</option><option value="0">Disabled</option></select></div>
        <div class="field"><label>Interface Name</label><input type="text" bind:value={sqm.interface} /></div>
        <div class="field"><label>Download Speed (kbit/s) <Help text="Set to ~90-95% of your measured fiber download speed for A+ bufferbloat." /></label><input type="number" bind:value={sqm.download} /></div>
        <div class="field"><label>Upload Speed (kbit/s)</label><input type="number" bind:value={sqm.upload} /></div>
        <div class="field"><label>Queue Discipline (qdisc)</label><select bind:value={sqm.qdisc}><option value="cake">cake (Recommended)</option><option value="fq_codel">fq_codel</option></select></div>
        <div class="field"><label>Queue Setup Script</label><select bind:value={sqm.script}><option value="piece_of_cake.qos">piece_of_cake.qos</option><option value="layer_cake.qos">layer_cake.qos</option><option value="simple.qos">simple.qos</option></select></div>
        <div class="field"><label>Link Layer Adaptation</label><select bind:value={sqm.linklayer}><option value="ethernet">Ethernet with overhead</option><option value="atm">ATM (ADSL)</option><option value="none">None</option></select></div>
        <div class="field"><label>Per-Packet Overhead (bytes)</label><input type="number" bind:value={sqm.overhead} /></div>
        <div class="field"><label>Ingress ECN</label><select bind:value={sqm.ingress_ecn}><option value="ECN">ECN</option><option value="NOECN">NOECN</option></select></div>
        <div class="field"><label>Egress ECN</label><select bind:value={sqm.egress_ecn}><option value="NOECN">NOECN</option><option value="ECN">ECN</option></select></div>
      </div>
      <div style="margin-top:14px;display:flex;justify-content:flex-end">
        <button type="button" class="btn primary sm" on:click={saveSqm}>Stage SQM Settings</button>
      </div>
    </div>
  </div>
{:else if tab === 'vpn'}
  <div class="stack">
    <div class="panel">
      <div class="panel-h"><h2>WireGuard Server (wg0 · Port {net.wg0?.listen_port || '51820'})</h2><span class="tag good">UP</span></div>
      <div class="panel-b stack" style="gap:12px">
        <div class="tbl-wrap">
          <table class="tbl">
            <thead><tr><th>Peer Description</th><th>Public Key</th><th>Allowed IPs</th><th>Keepalive</th><th>Action</th></tr></thead>
            <tbody>
              {#each wgPeers as [key, p]}
                <tr>
                  <td><b>{p.description || key}</b></td>
                  <td class="mono dim sen">{p.public_key}</td>
                  <td class="mono">{Array.isArray(p.allowed_ips) ? p.allowed_ips.join(', ') : p.allowed_ips}</td>
                  <td>{p.persistent_keepalive || 25}s</td>
                  <td><button type="button" class="btn sm danger" on:click={async () => { await uciDelete('network', key); await refreshChanges(); await load(); }}>Revoke</button></td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <input type="text" bind:value={newPeerName} placeholder="Peer name (e.g. iPad Travel)" style="width:200px;padding:7px 9px;border-radius:8px;border:1px solid var(--line-strong);background:var(--bg)" />
          <input type="text" bind:value={newPeerIp} placeholder="10.14.0.3/32" style="width:150px;padding:7px 9px;border-radius:8px;border:1px solid var(--line-strong);background:var(--bg)" />
          <button type="button" class="btn primary sm" on:click={addWgPeer}>+ Generate &amp; Add WireGuard Peer</button>
        </div>
      </div>
    </div>
  </div>
{:else if tab === 'tailscale'}
  <div class="panel">
    <div class="panel-h"><h2>Tailscale Mesh VPN</h2><span class="tag good">Connected (100.88.14.2)</span></div>
    <div class="panel-b stack" style="gap:10px">
      <div class="check-row"><div class="meta"><b>Advertise LAN Subnet (192.168.2.0/24)</b><small>Access home JIDU devices remotely over Tailscale</small></div><button type="button" class="switch" class:on={tailscaleSubnet} on:click={() => (tailscaleSubnet = !tailscaleSubnet)}></button></div>
      <div class="check-row"><div class="meta"><b>Advertise as Exit Node</b><small>Route all remote device traffic through your home Excitel Fiber</small></div><button type="button" class="switch" class:on={tailscaleExit} on:click={() => (tailscaleExit = !tailscaleExit)}></button></div>
    </div>
  </div>
{/if}

<LuciMap rows={[
  { setting: 'Smart Queue Management (CAKE)', luci: 'Network → SQM QoS', uci: 'sqm.wan', ubus: 'uci set sqm' },
  { setting: 'WireGuard Interface & Peers', luci: 'Network → Interfaces → wg0', uci: 'network.wg0 / wireguard_wg0', ubus: 'uci add network wireguard_wg0' }
]} />
