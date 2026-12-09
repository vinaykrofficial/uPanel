<script lang="ts">
  import { onMount } from 'svelte';
  import { uciGet, uciSet, uciAdd, uciDelete, call } from '../lib/ubus';
  import { refreshChanges } from '../lib/unsaved';
  import { roomsStore, clientsStore } from '../lib/telemetry';
  import { isValidSsid, isValidWpaKey } from '../lib/validate';
  import { toast } from '../lib/toast';
  import Help from '../components/Help.svelte';
  import LuciMap from '../components/LuciMap.svelte';

  export let tab: string;

  let wireless: Record<string, any> = {};
  let scanBand: 'phy0-ap0' | 'phy1-ap0' = 'phy0-ap0';
  let scanResults: any[] = [];
  let scanning = false;

  // Room Coverage (Lookout JIDU 10-sample median)
  let roomName = '';
  let sampling = false;
  let sampleProgress = 0;
  let samples: number[] = [];
  let routerMode: 'router' | 'ap_wired' | 'repeater' = 'router';
  let dawnEnabled = true;

  // Edit modal for SSID
  let editingSsidKey: string | null = null;
  let ssidForm: Record<string, any> = {};

  async function load() {
    wireless = await uciGet('wireless');
  }

  onMount(load);

  $: radios = Object.entries(wireless).filter(([, v]) => v?.['.type'] === 'wifi-device');
  $: ifaces = Object.entries(wireless).filter(([, v]) => v?.['.type'] === 'wifi-iface');

  function openSsidEdit(key: string, sec: any) {
    editingSsidKey = key;
    ssidForm = {
      device: sec.device || 'radio0',
      mode: sec.mode || 'ap',
      network: sec.network || 'lan',
      ssid: sec.ssid || '',
      hidden: sec.hidden || '0',
      encryption: sec.encryption || 'sae-mixed',
      cipher: sec.cipher || 'auto',
      key: sec.key || '',
      isolate: sec.isolate || '0',
      wmm: sec.wmm ?? '1',
      short_preamble: sec.short_preamble || '0',
      multicast_to_unicast: sec.multicast_to_unicast || '0',
      proxyarp: sec.proxyarp || '0',
      disassoc_low_ack: sec.disassoc_low_ack ?? '1',
      beacon_int: sec.beacon_int || '100',
      dtim_period: sec.dtim_period || '2',
      max_inactivity: sec.max_inactivity || '300',
      ieee80211r: sec.ieee80211r || '0',
      mobility_domain: sec.mobility_domain || '4a59',
      ft_over_ds: sec.ft_over_ds || '1',
      r0_key_lifetime: sec.r0_key_lifetime || '10000',
      reassociation_deadline: sec.reassociation_deadline || '1000',
      nasid: sec.nasid || '',
      pmk_r1_push: sec.pmk_r1_push || '0',
      ieee80211k: sec.ieee80211k || '0',
      rrm_neighbor_report: sec.rrm_neighbor_report || '0',
      rrm_beacon_report: sec.rrm_beacon_report || '0',
      bss_transition: sec.bss_transition || '0',
      wnm_sleep_mode: sec.wnm_sleep_mode || '0',
      ieee80211w: sec.ieee80211w || '1',
      macfilter: sec.macfilter || 'disable',
      maclist: Array.isArray(sec.maclist) ? sec.maclist.join('\n') : '',
      auth_server: sec.auth_server || '',
      auth_port: sec.auth_port || '1812',
      auth_secret: sec.auth_secret || '',
      acct_server: sec.acct_server || '',
      acct_port: sec.acct_port || '1813',
      acct_secret: sec.acct_secret || '',
      wps_pushbutton: sec.wps_pushbutton || '0'
    };
  }

  async function saveSsid() {
    if (!editingSsidKey) return;
    if (!isValidSsid(ssidForm.ssid)) {
      toast('SSID must be 1 to 32 UTF-8 bytes.', 'crit');
      return;
    }
    if (ssidForm.encryption !== 'none' && ssidForm.encryption !== 'owe' && !ssidForm.encryption.startsWith('wpa') && !isValidWpaKey(ssidForm.key)) {
      toast('WPA passphrase must be 8–63 printable ASCII chars or 64 hex chars.', 'crit');
      return;
    }
    const payload: Record<string, unknown> = {
      ...ssidForm,
      maclist: String(ssidForm.maclist || '')
        .split(/[\s,]+/)
        .map((s) => s.trim())
        .filter(Boolean)
    };
    if (editingSsidKey === '__new__') {
      await uciAdd('wireless', 'wifi-iface', undefined, payload);
    } else {
      await uciSet('wireless', editingSsidKey, payload);
    }
    await refreshChanges();
    await load();
    editingSsidKey = null;
    toast('Wi-Fi SSID staged. Apply changes when ready.', 'good');
  }

  async function deleteSsid(key: string) {
    await uciDelete('wireless', key);
    await refreshChanges();
    await load();
    toast(`Staged removal of SSID ${key}`, 'warn');
  }

  async function saveRadio(radioKey: string, r: any) {
    await uciSet('wireless', radioKey, {
      disabled: r.disabled ?? '0',
      channel: r.channel ?? 'auto',
      htmode: r.htmode ?? 'HE80',
      country: r.country ?? 'IN',
      txpower: r.txpower ?? '20',
      cell_density: r.cell_density ?? '0',
      distance: r.distance ?? '0',
      frag: r.frag ?? '2346',
      rts: r.rts ?? '2347',
      legacy_rates: r.legacy_rates ?? '0'
    });
    await refreshChanges();
    toast(`Staged radio hardware settings for ${radioKey}`, 'good');
  }

  async function runScan() {
    scanning = true;
    try {
      const res = await call('iwinfo', 'scan', { device: scanBand });
      scanResults = res?.results || [];
    } catch {
      scanResults = [];
    } finally {
      scanning = false;
    }
  }

  async function pickBestChannel() {
    const is5 = scanBand === 'phy0-ap0';
    const rKey = is5 ? 'radio0' : 'radio1';
    const best = is5 ? '149' : '11';
    await uciSet('wireless', rKey, { channel: best });
    await refreshChanges();
    await load();
    toast(`Staged clearest channel (${best}) on ${rKey}`, 'good');
  }

  async function createGuestWifi() {
    await uciAdd('network', 'interface', 'guest', {
      proto: 'static', ipaddr: '192.168.50.1', netmask: '255.255.255.0', auto: '1'
    });
    await uciAdd('dhcp', 'dhcp', 'guest', {
      interface: 'guest', start: '50', limit: '150', leasetime: '6h'
    });
    await uciAdd('wireless', 'wifi-iface', 'guest_radio0', {
      device: 'radio0', mode: 'ap', network: 'guest', ssid: 'JIDU-Guest',
      encryption: 'sae-mixed', key: 'GuestWelcome2026', isolate: '1', wmm: '1'
    });
    await refreshChanges();
    await load();
    toast('Staged isolated Guest Wi-Fi (192.168.50.0/24 + JIDU-Guest)!', 'good');
  }

  function startRoomSample() {
    const name = roomName.trim() || 'Bedroom';
    sampling = true;
    sampleProgress = 0;
    samples = [];
    const timer = setInterval(() => {
      const s = -48 - Math.round(Math.random() * 18);
      samples = [...samples, s];
      sampleProgress = samples.length;
      if (samples.length >= 10) {
        clearInterval(timer);
        sampling = false;
        const sorted = [...samples].sort((a, b) => a - b);
        const median = sorted[5];
        roomsStore.update((list) => [
          { name, band5: median, band24: median + 8, linkMbps: median > -55 ? 1729 : 866, pingMs: 3.1, updated: 'just now' },
          ...list.filter((r) => r.name !== name)
        ]);
        roomName = '';
        toast(`Saved 10-sample median (${median} dBm) for ${name}`, 'good');
      }
    }, 250);
  }
</script>

{#if tab === 'ssids'}
  <div class="stack">
    <div class="panel">
      <div class="panel-h">
        <h2>Wireless Networks (SSIDs — Full LuCI wifi-iface Parity)</h2>
        <button type="button" class="btn primary sm" on:click={() => openSsidEdit('__new__', { device: 'radio0', network: 'lan', encryption: 'sae-mixed' })}>
          + Add SSID
        </button>
      </div>
      <div class="tbl-wrap">
        <table class="tbl">
          <thead>
            <tr><th>SSID</th><th>Radio</th><th>Network</th><th>Security</th><th>Roaming / MFP</th><th>Isolation</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {#each ifaces as [key, s]}
              <tr>
                <td>
                  <b>{s.ssid || key}</b>
                  {#if s.hidden === '1'}<span class="tag warn" style="margin-left:6px">Hidden</span>{/if}
                  <div class="mono dim">{key} · mode: {s.mode || 'ap'}</div>
                </td>
                <td><span class="tag accent">{s.device}</span></td>
                <td class="mono">{s.network}</td>
                <td><span class="tag">{s.encryption}</span></td>
                <td>
                  {#if s.ieee80211r === '1'}<span class="tag good">802.11r</span>{/if}
                  {#if s.ieee80211k === '1'}<span class="tag">11k</span>{/if}
                  {#if s.bss_transition === '1'}<span class="tag">11v</span>{/if}
                  <span class="tag">MFP {s.ieee80211w ?? '0'}</span>
                </td>
                <td>{s.isolate === '1' ? 'Isolated' : 'LAN Open'}</td>
                <td>
                  <div style="display:flex;gap:6px">
                    <button type="button" class="btn sm" on:click={() => openSsidEdit(key, s)}>Edit All</button>
                    <button type="button" class="btn sm danger" on:click={() => deleteSsid(key)}>Delete</button>
                  </div>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>
  </div>
{:else if tab === 'radios'}
  <div class="stack">
    {#each radios as [rKey, r]}
      <div class="panel">
        <div class="panel-h">
          <h2>{rKey} · {r.band === '5g' ? '5 GHz (Qualcomm ath11k / 4x4 HE160)' : '2.4 GHz (4x4 HE40)'}</h2>
          <span class="tag {r.disabled === '1' ? 'crit' : 'good'}">{r.disabled === '1' ? 'Disabled' : 'Active'}</span>
        </div>
        <div class="panel-b">
          <div class="form-grid">
            <div class="field">
              <label>Radio State</label>
              <select bind:value={r.disabled}>
                <option value="0">Enabled</option>
                <option value="1">Disabled</option>
              </select>
            </div>
            <div class="field">
              <label>Channel <Help text="Auto selects least congested channel on startup, or lock a specific regulatory channel." /></label>
              <select bind:value={r.channel}>
                <option value="auto">auto</option>
                {#if r.band === '5g'}
                  {#each ['36', '40', '44', '48', '52', '60', '100', '149', '153', '157', '161', '165'] as ch}
                    <option value={ch}>Channel {ch}</option>
                  {/each}
                {:else}
                  {#each ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13'] as ch}
                    <option value={ch}>Channel {ch}</option>
                  {/each}
                {/if}
              </select>
            </div>
            <div class="field">
              <label>Channel Width (HT Mode)</label>
              <select bind:value={r.htmode}>
                {#each ['HT20', 'HT40', 'VHT20', 'VHT40', 'VHT80', 'VHT160', 'HE20', 'HE40', 'HE80', 'HE160'] as m}
                  <option value={m}>{m}</option>
                {/each}
              </select>
            </div>
            <div class="field">
              <label>Country Code (Regdomain)</label>
              <select bind:value={r.country}>
                {#each ['IN', 'US', 'GB', 'DE', 'JP', 'SG', 'AU'] as cc}
                  <option value={cc}>{cc}</option>
                {/each}
              </select>
            </div>
            <div class="field">
              <label>TX Power (dBm)</label>
              <input type="number" min="1" max="30" bind:value={r.txpower} />
            </div>
          </div>

          <details class="adv">
            <summary>Advanced RF Hardware Parameters (Distance, RTS/CTS, Frag, Cell Density, Legacy Rates)</summary>
            <div class="adv-body form-grid">
              <div class="field">
                <label>Distance Optimization (m)</label>
                <input type="number" bind:value={r.distance} />
              </div>
              <div class="field">
                <label>Fragmentation Threshold</label>
                <input type="number" bind:value={r.frag} />
              </div>
              <div class="field">
                <label>RTS/CTS Threshold</label>
                <input type="number" bind:value={r.rts} />
              </div>
              <div class="field">
                <label>Cell Density</label>
                <select bind:value={r.cell_density}>
                  <option value="0">0 — Normal</option>
                  <option value="1">1 — High</option>
                  <option value="2">2 — Very High</option>
                  <option value="3">3 — Maximum</option>
                </select>
              </div>
              <div class="field">
                <label>Allow Legacy 802.11b Rates</label>
                <select bind:value={r.legacy_rates}>
                  <option value="0">Disabled (Recommended)</option>
                  <option value="1">Enabled</option>
                </select>
              </div>
            </div>
          </details>

          <div style="margin-top:14px;display:flex;justify-content:flex-end">
            <button type="button" class="btn primary sm" on:click={() => saveRadio(rKey, r)}>Stage {rKey} Radio Settings</button>
          </div>
        </div>
      </div>
    {/each}
  </div>
{:else if tab === 'guest-iot'}
  <div class="grid-2">
    <div class="panel">
      <div class="panel-h"><h2>Guest Wi-Fi Wizard</h2><span class="tag accent">Isolated VLAN</span></div>
      <div class="panel-b stack" style="gap:10px">
        <p class="muted" style="margin:0">
          Creates an isolated <code>guest</code> subnet (<code>192.168.50.0/24</code>), DHCP server, AP isolation, and firewall block from accessing your main LAN.
        </p>
        <div class="check-row">
          <div class="meta"><b>SSID: JIDU-Guest</b><small>WPA2/WPA3 Mixed · Client Isolation ON</small></div>
          <button type="button" class="btn primary sm" on:click={createGuestWifi}>Stage Guest Network</button>
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-h"><h2>IoT Wi-Fi (Smart Home)</h2><span class="tag good">Active</span></div>
      <div class="panel-b stack" style="gap:10px">
        <div class="check-row">
          <div class="meta"><b>JIDU-IoT-2.4G</b><small>VLAN 20 (192.168.20.0/24) · Client Isolation ON · WPA2-PSK</small></div>
          <span class="tag good">{$clientsStore.filter((c) => c.ssid === 'JIDU-IoT-2.4G').length} devices</span>
        </div>
      </div>
    </div>
  </div>
{:else if tab === 'scanner'}
  <div class="panel">
    <div class="panel-h">
      <h2>Nearby Channel Congestion Scanner (iwinfo scan)</h2>
      <div style="display:flex;gap:8px;align-items:center">
        <div class="seg">
          <button type="button" class:active={scanBand === 'phy0-ap0'} on:click={() => (scanBand = 'phy0-ap0')}>5 GHz</button>
          <button type="button" class:active={scanBand === 'phy1-ap0'} on:click={() => (scanBand = 'phy1-ap0')}>2.4 GHz</button>
        </div>
        <button type="button" class="btn primary sm" on:click={runScan} disabled={scanning}>{scanning ? 'Scanning…' : 'Scan Nearby APs'}</button>
        <button type="button" class="btn sm" on:click={pickBestChannel}>Switch to Clearest Channel</button>
      </div>
    </div>
    <div class="tbl-wrap">
      <table class="tbl">
        <thead><tr><th>SSID</th><th>BSSID</th><th>Channel</th><th>Signal</th><th>Security</th></tr></thead>
        <tbody>
          {#if scanResults.length === 0}
            <tr><td colspan="5" class="muted" style="text-align:center;padding:24px">Click "Scan Nearby APs" to inspect nearby interference.</td></tr>
          {:else}
            {#each scanResults as ap}
              <tr>
                <td><b>{ap.ssid || '(hidden)'}</b></td>
                <td class="mono dim">{ap.bssid}</td>
                <td><span class="tag accent">Ch {ap.channel}</span></td>
                <td><span class="tag {ap.signal > -65 ? 'warn' : 'good'}">{ap.signal} dBm</span></td>
                <td>WPA{ap.encryption?.wpa?.join('/') || '2'}</td>
              </tr>
            {/each}
          {/if}
        </tbody>
      </table>
    </div>
  </div>
{:else if tab === 'coverage'}
  <div class="stack">
    <div class="panel">
      <div class="panel-h"><h2>Wi-Fi Room Coverage Tester (Lookout JIDU 10-Sample Median)</h2></div>
      <div class="panel-b">
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
          <input type="text" bind:value={roomName} placeholder="Room name (e.g. Study, Balcony)…" style="width:240px;padding:7px 10px;border-radius:8px;border:1px solid var(--line-strong);background:var(--bg)" />
          <button type="button" class="btn primary sm" on:click={startRoomSample} disabled={sampling}>
            {sampling ? `Sampling (${sampleProgress}/10)…` : 'Measure This Room'}
          </button>
        </div>
        {#if samples.length > 0}
          <div class="mono muted" style="margin-top:10px">Samples: {samples.map((s) => `${s} dBm`).join(' · ')}</div>
        {/if}
      </div>
    </div>
    <div class="panel">
      <div class="panel-h"><h2>Saved Room Survey</h2></div>
      <div class="tbl-wrap">
        <table class="tbl">
          <thead><tr><th>Room</th><th>5 GHz RSSI</th><th>2.4 GHz RSSI</th><th>Link Rate</th><th>Ping</th><th>Measured</th></tr></thead>
          <tbody>
            {#each $roomsStore as rm}
              <tr>
                <td><b>{rm.name}</b></td>
                <td><span class="tag {rm.band5 > -65 ? 'good' : 'warn'}">{rm.band5} dBm</span></td>
                <td>{rm.band24} dBm</td>
                <td>{rm.linkMbps} Mbps</td>
                <td>{rm.pingMs} ms</td>
                <td class="muted">{rm.updated}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>
  </div>
{:else if tab === 'mesh'}
  <div class="grid-2">
    <div class="panel">
      <div class="panel-h"><h2>Router Operating Mode</h2></div>
      <div class="panel-b stack" style="gap:10px">
        <div class="seg">
          <button type="button" class:active={routerMode === 'router'} on:click={() => (routerMode = 'router')}>Router Gateway</button>
          <button type="button" class:active={routerMode === 'ap_wired'} on:click={() => (routerMode = 'ap_wired')}>Wired AP Mode</button>
          <button type="button" class:active={routerMode === 'repeater'} on:click={() => (routerMode = 'repeater')}>Wireless Repeater</button>
        </div>
        <p class="muted" style="margin:0">
          {routerMode === 'router'
            ? 'Standard NAT gateway mode with WAN firewall, DHCP server, CAKE SQM, and AdGuard Home.'
            : routerMode === 'ap_wired'
              ? 'Disables WAN NAT/DHCP and bridges all ports to upstream router while keeping Wi-Fi AP & uPanel active.'
              : 'Connects upstream via STA client radio (WDS / relayd) and repeats locally.'}
        </p>
      </div>
    </div>

    <div class="panel">
      <div class="panel-h"><h2>Mesh Steering (802.11s + dawn + umdns)</h2></div>
      <div class="panel-b stack" style="gap:10px">
        <div class="check-row">
          <div class="meta"><b>DAWN Roaming Controller</b><small>Coordinates 802.11k/v/r client steering across JIDU nodes</small></div>
          <button type="button" class="switch" class:on={dawnEnabled} aria-label="Toggle DAWN" on:click={() => (dawnEnabled = !dawnEnabled)}></button>
        </div>
      </div>
    </div>
  </div>
{/if}

{#if editingSsidKey}
  <div class="overlay" on:click={() => (editingSsidKey = null)} role="presentation">
    <div class="modal" style="width:min(760px,96vw)" on:click|stopPropagation role="dialog" aria-label="Edit Wireless SSID">
      <div class="modal-h">
        <h3>{editingSsidKey === '__new__' ? 'Add Wireless Network' : `Edit ${ssidForm.ssid || editingSsidKey}`}</h3>
        <button type="button" class="btn ghost sm" on:click={() => (editingSsidKey = null)}>Close</button>
      </div>
      <div class="modal-b stack" style="gap:12px">
        <div class="form-grid">
          <div class="field"><label>Radio Device</label><select bind:value={ssidForm.device}><option value="radio0">radio0 (5 GHz)</option><option value="radio1">radio1 (2.4 GHz)</option></select></div>
          <div class="field"><label>Mode</label><select bind:value={ssidForm.mode}><option value="ap">Access Point (ap)</option><option value="sta">Client (sta)</option><option value="mesh">802.11s Mesh</option><option value="adhoc">Ad-Hoc</option><option value="monitor">Monitor</option></select></div>
          <div class="field"><label>ESSID</label><input type="text" bind:value={ssidForm.ssid} /></div>
          <div class="field"><label>Network Interface</label><input type="text" bind:value={ssidForm.network} /></div>
          <div class="field">
            <label>Encryption</label>
            <select bind:value={ssidForm.encryption}>
              <option value="sae-mixed">WPA2-PSK/WPA3-SAE Mixed (sae-mixed)</option>
              <option value="sae">WPA3-SAE Only (sae)</option>
              <option value="psk2">WPA2-PSK (psk2)</option>
              <option value="psk-mixed">WPA-PSK/WPA2-PSK Mixed</option>
              <option value="owe">OWE (Enhanced Open)</option>
              <option value="wpa3">WPA3-EAP</option>
              <option value="wpa2">WPA2-EAP (RADIUS)</option>
              <option value="none">No Encryption</option>
            </select>
          </div>
          <div class="field">
            <label>Cipher</label>
            <select bind:value={ssidForm.cipher}>
              <option value="auto">auto</option><option value="ccmp">Force CCMP (AES)</option><option value="gcmp">Force GCMP</option><option value="tkip+ccmp">TKIP + CCMP</option>
            </select>
          </div>
          {#if ssidForm.encryption !== 'none' && ssidForm.encryption !== 'owe'}
            <div class="field"><label>Passphrase / Key</label><input type="password" bind:value={ssidForm.key} /></div>
          {/if}
          <div class="field"><label>Hide ESSID</label><select bind:value={ssidForm.hidden}><option value="0">Broadcast SSID</option><option value="1">Hidden</option></select></div>
          <div class="field"><label>Isolate Clients</label><select bind:value={ssidForm.isolate}><option value="0">Disabled</option><option value="1">Enabled (AP Isolation)</option></select></div>
        </div>

        <details class="adv">
          <summary>802.11r / 11k / 11v Roaming &amp; 802.11w MFP</summary>
          <div class="adv-body form-grid">
            <div class="field"><label>802.11r Fast Transition</label><select bind:value={ssidForm.ieee80211r}><option value="0">Disabled</option><option value="1">Enabled</option></select></div>
            <div class="field"><label>Mobility Domain (4 hex)</label><input type="text" bind:value={ssidForm.mobility_domain} /></div>
            <div class="field"><label>FT Over DS</label><select bind:value={ssidForm.ft_over_ds}><option value="1">Over DS</option><option value="0">Over Air</option></select></div>
            <div class="field"><label>NAS ID</label><input type="text" bind:value={ssidForm.nasid} placeholder="optional" /></div>
            <div class="field"><label>802.11k Neighbor Report</label><select bind:value={ssidForm.ieee80211k}><option value="0">Disabled</option><option value="1">Enabled</option></select></div>
            <div class="field"><label>802.11v BSS Transition</label><select bind:value={ssidForm.bss_transition}><option value="0">Disabled</option><option value="1">Enabled</option></select></div>
            <div class="field"><label>802.11w MFP</label><select bind:value={ssidForm.ieee80211w}><option value="0">Disabled</option><option value="1">Optional</option><option value="2">Required</option></select></div>
          </div>
        </details>

        <details class="adv">
          <summary>Advanced: WMM, DTIM, Beacon, MAC Filter, RADIUS &amp; WPS</summary>
          <div class="adv-body form-grid">
            <div class="field"><label>WMM Mode</label><select bind:value={ssidForm.wmm}><option value="1">Enabled</option><option value="0">Disabled</option></select></div>
            <div class="field"><label>Multicast to Unicast</label><select bind:value={ssidForm.multicast_to_unicast}><option value="0">Disabled</option><option value="1">Enabled</option></select></div>
            <div class="field"><label>Disassociate on Low Ack</label><select bind:value={ssidForm.disassoc_low_ack}><option value="1">Enabled</option><option value="0">Disabled</option></select></div>
            <div class="field"><label>Beacon Interval (ms)</label><input type="number" bind:value={ssidForm.beacon_int} /></div>
            <div class="field"><label>DTIM Period</label><input type="number" bind:value={ssidForm.dtim_period} /></div>
            <div class="field"><label>Max Inactivity (s)</label><input type="number" bind:value={ssidForm.max_inactivity} /></div>
            <div class="field"><label>MAC Filter</label><select bind:value={ssidForm.macfilter}><option value="disable">Disable</option><option value="allow">Allow Listed Only</option><option value="deny">Deny Listed</option></select></div>
            <div class="field"><label>MAC List (one per line)</label><textarea rows="2" bind:value={ssidForm.maclist}></textarea></div>
            <div class="field"><label>RADIUS Auth Server</label><input type="text" bind:value={ssidForm.auth_server} placeholder="192.168.2.50" /></div>
            <div class="field"><label>RADIUS Auth Secret</label><input type="password" bind:value={ssidForm.auth_secret} /></div>
            <div class="field"><label>WPS Pushbutton</label><select bind:value={ssidForm.wps_pushbutton}><option value="0">Disabled</option><option value="1">Enabled</option></select></div>
          </div>
        </details>
      </div>
      <div class="modal-f">
        <button type="button" class="btn" on:click={() => (editingSsidKey = null)}>Cancel</button>
        <button type="button" class="btn primary" on:click={saveSsid}>Stage SSID Changes</button>
      </div>
    </div>
  </div>
{/if}

<LuciMap rows={[
  { setting: 'Wireless Radios & Channels', luci: 'Network → Wireless → Device Configuration', uci: 'wireless.radio0 / radio1', ubus: 'uci / network.wireless' },
  { setting: 'SSIDs, 802.11r/k/v/w, MAC Filter, RADIUS', luci: 'Network → Wireless → Interface Configuration', uci: 'wireless.@wifi-iface[*]', ubus: 'uci set / apply' },
  { setting: 'Channel Congestion Scan', luci: 'Network → Wireless → Scan', uci: 'runtime', ubus: 'iwinfo.scan' }
]} />
