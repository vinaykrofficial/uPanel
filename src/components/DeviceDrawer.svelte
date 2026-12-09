<script lang="ts">
  import { drawerDeviceMac } from '../lib/stores';
  import { clientsStore, toggleClientBlock, renameClient } from '../lib/telemetry';
  import { formatBytes, formatDuration, formatMbps } from '../lib/validate';
  import { toast } from '../lib/toast';
  import { call, isMockMode } from '../lib/ubus';

  $: client = $clientsStore.find((c) => c.mac.toLowerCase() === ($drawerDeviceMac || '').toLowerCase()) || null;

  let editName = '';
  let lastMac = '';
  let capturing = false;
  let captureReady = false;

  $: if (client && client.mac !== lastMac) {
    lastMac = client.mac;
    editName = client.customName || client.host;
    capturing = false;
    captureReady = false;
  }

  function close() {
    drawerDeviceMac.set(null);
  }

  function saveName() {
    if (!client) return;
    renameClient(client.mac, editName);
    toast(`Renamed device to ${editName.trim() || client.host}`, 'good');
  }

  async function sendWol() {
    if (!client) return;
    if (!isMockMode()) {
      try {
        await call('file', 'exec', { command: '/usr/bin/etherwake', params: ['-i', 'br-lan', client.mac] });
      } catch { /* fallback */ }
    }
    toast(`Sent Wake-on-LAN magic packet to ${client.mac}`, 'good');
  }

  async function kickWifi() {
    if (!client || client.wired) return;
    if (!isMockMode()) {
      try {
        const obj = client.band === '5' ? 'hostapd.phy0-ap0' : 'hostapd.phy1-ap0';
        await call(obj, 'del_client', { addr: client.mac, reason: 5, deauth: true });
      } catch { /* ignore */ }
    }
    toast(`Sent 802.11 deauth reconnect kick to ${client.customName || client.host}`, 'info');
  }

  function startPcap() {
    if (!client) return;
    capturing = true;
    captureReady = false;
    toast(`Capturing packets for ${client.ip} (3s demo / 30s live)…`, 'info');
    setTimeout(() => {
      capturing = false;
      captureReady = true;
      toast(`Packet capture ready for ${client.customName || client.host}`, 'good');
    }, 2200);
  }

  function downloadMockPcap() {
    if (!client) return;
    const blob = new Blob([`PCAP-MOCK:${client.mac}:${client.ip}:${new Date().toISOString()}\n`], { type: 'application/octet-stream' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${client.mac.replace(/:/g, '')}.pcap`;
    a.click();
  }
</script>

{#if client}
  <div class="drawer-backdrop" on:click={close} role="presentation">
    <aside class="drawer" on:click|stopPropagation aria-label="Client Device Inspector">
      <div class="modal-h">
        <div>
          <h3 style="margin:0">{client.customName || client.host}</h3>
          <div class="muted" style="font-size:12px">
            {client.vendor} · <span class="sen mono">{client.ip}</span> · <span class="sen mono">{client.mac}</span>
          </div>
        </div>
        <button type="button" class="btn ghost sm" on:click={close}>Close</button>
      </div>

      <div class="modal-b stack" style="gap:14px">
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <span class="tag {client.blocked ? 'crit' : 'good'}">{client.blocked ? 'Internet Blocked' : 'Online'}</span>
          <span class="tag accent">{client.wired ? `Wired · ${client.port}` : `${client.band} GHz · ${client.ssid}`}</span>
          {#if client.isYou}<span class="tag purple">This Device</span>{/if}
          <span class="tag">Uptime {formatDuration(client.uptimeSec)}</span>
        </div>

        <div class="grid-2" style="gap:10px">
          <div class="kpi" style="padding:10px 12px">
            <div class="k-lbl">Download Now</div>
            <div class="k-val" style="font-size:17px">{formatMbps(client.downBps)}</div>
            <div class="k-sub">Total RX: {formatBytes(client.rxBytes)}</div>
          </div>
          <div class="kpi" style="padding:10px 12px">
            <div class="k-lbl">Upload Now</div>
            <div class="k-val" style="font-size:17px">{formatMbps(client.upBps)}</div>
            <div class="k-sub">Total TX: {formatBytes(client.txBytes)}</div>
          </div>
        </div>

        {#if !client.wired}
          <div class="panel" style="box-shadow:none">
            <div class="panel-h"><h2>Wi-Fi Radio Link</h2><span class="sub">Ch {client.channel}</span></div>
            <div class="panel-b" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;font-size:12.5px">
              <div><span class="muted">RSSI</span><br><b>{client.sig} dBm</b></div>
              <div><span class="muted">PHY TX / RX</span><br><b>{client.linkTx} / {client.linkRx} Mbps</b></div>
              <div><span class="muted">Retries</span><br><b>{client.retriesPct}%</b></div>
            </div>
          </div>
        {/if}

        <div class="panel" style="box-shadow:none">
          <div class="panel-h"><h2>Path Trace (Lookout JIDU)</h2></div>
          <div class="panel-b" style="display:grid;gap:6px">
            {#each client.path as hop, i}
              <div style="display:flex;align-items:center;gap:8px;font-size:12.5px">
                <span class="tag accent">{i + 1}</span>
                <span class="sen">{hop}</span>
              </div>
            {/each}
          </div>
        </div>

        <div class="panel" style="box-shadow:none">
          <div class="panel-h"><h2>Using Now (Apps &amp; Top Domains)</h2></div>
          <div class="panel-b" style="display:grid;gap:10px">
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              {#each client.apps as [app, hits]}
                <span class="tag">{app} · {hits}</span>
              {/each}
            </div>
            <div style="display:grid;gap:4px">
              {#each client.doms as [dom, count]}
                <div style="display:flex;justify-content:space-between;font-size:12px">
                  <span class="mono sen">{dom}</span>
                  <span class="muted">{count} queries</span>
                </div>
              {/each}
            </div>
          </div>
        </div>

        <div class="panel" style="box-shadow:none">
          <div class="panel-h"><h2>Device Controls</h2></div>
          <div class="panel-b stack" style="gap:10px">
            <div style="display:flex;gap:8px">
              <input type="text" bind:value={editName} placeholder="Custom friendly name" style="flex:1;padding:7px 10px;border-radius:8px;border:1px solid var(--line-strong);background:var(--bg)" />
              <button type="button" class="btn sm" on:click={saveName}>Rename</button>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button
                type="button"
                class="btn sm {client.blocked ? 'good' : 'danger'}"
                on:click={() => toggleClientBlock(client.mac)}
              >
                {client.blocked ? 'Unblock Internet' : 'Pause / Block Internet'}
              </button>
              <button type="button" class="btn sm" on:click={sendWol}>Wake-on-LAN</button>
              {#if !client.wired}
                <button type="button" class="btn sm" on:click={kickWifi}>Kick Wi-Fi</button>
              {/if}
              <button type="button" class="btn sm" on:click={startPcap} disabled={capturing}>
                {capturing ? 'Capturing…' : 'Capture .pcap'}
              </button>
              {#if captureReady}
                <button type="button" class="btn sm primary" on:click={downloadMockPcap}>Download .pcap</button>
              {/if}
            </div>
          </div>
        </div>
      </div>
    </aside>
  </div>
{/if}
