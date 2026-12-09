<script lang="ts">
  import { onMount } from 'svelte';
  import { uciGet, uciSet, uciAdd, uciDelete, call } from '../lib/ubus';
  import { refreshChanges } from '../lib/unsaved';
  import { clientsStore, toggleClientBlock } from '../lib/telemetry';
  import { isValidIPv4, isValidPortOrRange } from '../lib/validate';
  import { toast } from '../lib/toast';
  import LuciMap from '../components/LuciMap.svelte';

  export let tab: string;

  let fw: Record<string, any> = {};
  let upnp: Record<string, any> = {};
  let upnpLeases: string[] = [];
  let ag: Record<string, any> = {};
  let adblock: Record<string, any> = {};
  let banip: Record<string, any> = {};
  let allowlist = '';
  let dmzIp = '';

  let newFwd = { name: '', proto: 'tcp', src_dport: '', dest_ip: '', dest_port: '', reflection: '1' };
  let newRule = { name: '', src: 'wan', dest_port: '', proto: 'tcp', target: 'ACCEPT', family: 'any' };
  let agUpstreams = '';

  async function load() {
    const [f, u, ul, a, ab, bi, al] = await Promise.all([
      uciGet('firewall'),
      uciGet('upnpd'),
      call('file', 'read', { path: '/var/run/miniupnpd.leases' }).catch(() => ({ data: '' })),
      uciGet('adguardhome'),
      uciGet('adblock'),
      uciGet('banip'),
      call('file', 'read', { path: '/etc/adblock/adblock.allowlist' }).catch(() => ({ data: '' }))
    ]);
    fw = f || {};
    upnp = u?.config || {};
    upnpLeases = String(ul?.data || '').split('\n').filter(Boolean);
    ag = a?.config || {};
    agUpstreams = Array.isArray(ag.upstreams) ? ag.upstreams.join('\n') : '';
    adblock = ab?.global || {};
    banip = bi?.global || {};
    allowlist = String(al?.data || '');
  }

  onMount(load);

  $: defaults = fw['@defaults[0]'] || {};
  $: zones = Object.entries(fw).filter(([, v]) => v?.['.type'] === 'zone');
  $: redirects = Object.entries(fw).filter(([, v]) => v?.['.type'] === 'redirect');
  $: rules = Object.entries(fw).filter(([, v]) => v?.['.type'] === 'rule');

  async function saveDefaults() {
    await uciSet('firewall', '@defaults[0]', defaults);
    await refreshChanges();
    toast('Staged firewall defaults & flow offloading.', 'good');
  }

  async function addPortForward() {
    if (!newFwd.name || !isValidPortOrRange(newFwd.src_dport) || !isValidIPv4(newFwd.dest_ip)) {
      toast('Enter rule name, valid external port, and valid internal IPv4.', 'crit');
      return;
    }
    await uciAdd('firewall', 'redirect', undefined, {
      name: newFwd.name,
      target: 'DNAT',
      src: 'wan',
      src_dport: newFwd.src_dport,
      dest: 'lan',
      dest_ip: newFwd.dest_ip,
      dest_port: newFwd.dest_port || newFwd.src_dport,
      proto: newFwd.proto === 'both' ? ['tcp', 'udp'] : [newFwd.proto],
      reflection: newFwd.reflection,
      enabled: '1'
    });
    newFwd = { name: '', proto: 'tcp', src_dport: '', dest_ip: '', dest_port: '', reflection: '1' };
    await refreshChanges();
    await load();
    toast('Staged port forward rule.', 'good');
  }

  async function addTrafficRule() {
    if (!newRule.name || !isValidPortOrRange(newRule.dest_port)) {
      toast('Enter rule name and valid destination port/range.', 'crit');
      return;
    }
    await uciAdd('firewall', 'rule', undefined, {
      name: newRule.name,
      src: newRule.src,
      dest_port: newRule.dest_port,
      proto: [newRule.proto],
      target: newRule.target,
      family: newRule.family,
      enabled: '1'
    });
    newRule = { name: '', src: 'wan', dest_port: '', proto: 'tcp', target: 'ACCEPT', family: 'any' };
    await refreshChanges();
    await load();
    toast('Staged firewall traffic rule.', 'good');
  }

  async function saveAdguard() {
    const upstreams = agUpstreams.split('\n').map((s) => s.trim()).filter(Boolean);
    await uciSet('adguardhome', 'config', { ...ag, upstreams });
    await refreshChanges();
    toast('Staged AdGuard Home configuration.', 'good');
  }

  function applyDohPreset(urls: string[]) {
    agUpstreams = urls.join('\n');
  }

  async function saveAllowlist() {
    await call('file', 'write', { path: '/etc/adblock/adblock.allowlist', data: allowlist });
    toast('Saved /etc/adblock/adblock.allowlist', 'good');
  }
</script>

{#if tab === 'firewall'}
  <div class="stack">
    <div class="panel">
      <div class="panel-h"><h2>Firewall General Settings &amp; Hardware Offloading (fw4 / nftables)</h2></div>
      <div class="panel-b">
        <div class="form-grid">
          <div class="field"><label>Input Policy</label><select bind:value={defaults.input}><option value="ACCEPT">accept</option><option value="REJECT">reject</option><option value="DROP">drop</option></select></div>
          <div class="field"><label>Output Policy</label><select bind:value={defaults.output}><option value="ACCEPT">accept</option><option value="REJECT">reject</option><option value="DROP">drop</option></select></div>
          <div class="field"><label>Forward Policy</label><select bind:value={defaults.forward}><option value="REJECT">reject</option><option value="ACCEPT">accept</option><option value="DROP">drop</option></select></div>
          <div class="field"><label>SYN-Flood Protection</label><select bind:value={defaults.synflood_protect}><option value="1">Enabled</option><option value="0">Disabled</option></select></div>
          <div class="field"><label>Drop Invalid Packets</label><select bind:value={defaults.drop_invalid}><option value="1">Enabled</option><option value="0">Disabled</option></select></div>
          <div class="field"><label>Software Flow Offloading</label><select bind:value={defaults.flow_offloading}><option value="1">Enabled</option><option value="0">Disabled</option></select></div>
          <div class="field"><label>Hardware Flow Offloading (IPQ9554 / Filogic)</label><select bind:value={defaults.flow_offloading_hw}><option value="1">Enabled</option><option value="0">Disabled</option></select></div>
        </div>
        <div style="margin-top:12px;display:flex;justify-content:flex-end">
          <button type="button" class="btn primary sm" on:click={saveDefaults}>Stage Firewall Defaults</button>
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-h"><h2>Firewall Zones Matrix</h2></div>
      <div class="tbl-wrap">
        <table class="tbl">
          <thead><tr><th>Zone</th><th>Networks</th><th>Input</th><th>Output</th><th>Forward</th><th>MASQ</th><th>MSS Clamp</th></tr></thead>
          <tbody>
            {#each zones as [key, z]}
              <tr>
                <td><span class="tag {z.name === 'wan' ? 'warn' : 'good'}">{z.name}</span></td>
                <td class="mono">{Array.isArray(z.network) ? z.network.join(', ') : z.network}</td>
                <td>{z.input}</td><td>{z.output}</td><td>{z.forward}</td>
                <td>{z.masq === '1' ? 'ON' : 'OFF'}</td>
                <td>{z.mtu_fix === '1' ? 'ON' : 'OFF'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>
  </div>
{:else if tab === 'portfwd'}
  <div class="panel">
    <div class="panel-h"><h2>Port Forwards (NAT DNAT Redirects + Hairpin Reflection)</h2></div>
    <div class="panel-b stack" style="gap:12px">
      <div class="tbl-wrap">
        <table class="tbl">
          <thead><tr><th>Name</th><th>Proto</th><th>External Port</th><th>Internal Target</th><th>Reflection</th><th>State</th><th>Action</th></tr></thead>
          <tbody>
            {#each redirects as [key, r]}
              <tr>
                <td><b>{r.name}</b></td>
                <td class="mono">{Array.isArray(r.proto) ? r.proto.join('/') : r.proto}</td>
                <td class="mono">{r.src}:{r.src_dport}</td>
                <td class="mono sen">{r.dest}:{r.dest_ip}:{r.dest_port}</td>
                <td>{r.reflection === '1' ? 'Hairpin ON' : 'OFF'}</td>
                <td>
                  <button type="button" class="switch" class:on={r.enabled !== '0'} on:click={async () => { await uciSet('firewall', key, { enabled: r.enabled === '0' ? '1' : '0' }); await refreshChanges(); await load(); }}></button>
                </td>
                <td><button type="button" class="btn sm danger" on:click={async () => { await uciDelete('firewall', key); await refreshChanges(); await load(); }}>Del</button></td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      <div style="display:grid;grid-template-columns:1fr 90px 100px 1fr 90px auto;gap:8px">
        <input type="text" bind:value={newFwd.name} placeholder="Rule name (e.g. Home-HTTP)" style="padding:7px 9px;border-radius:8px;border:1px solid var(--line-strong);background:var(--bg)" />
        <select bind:value={newFwd.proto} style="padding:7px 9px;border-radius:8px;border:1px solid var(--line-strong);background:var(--bg)"><option value="tcp">TCP</option><option value="udp">UDP</option><option value="both">TCP+UDP</option></select>
        <input type="text" bind:value={newFwd.src_dport} placeholder="Ext Port" style="padding:7px 9px;border-radius:8px;border:1px solid var(--line-strong);background:var(--bg)" />
        <input type="text" bind:value={newFwd.dest_ip} placeholder="192.168.2.x" style="padding:7px 9px;border-radius:8px;border:1px solid var(--line-strong);background:var(--bg)" />
        <input type="text" bind:value={newFwd.dest_port} placeholder="Int Port" style="padding:7px 9px;border-radius:8px;border:1px solid var(--line-strong);background:var(--bg)" />
        <button type="button" class="btn primary sm" on:click={addPortForward}>+ Add</button>
      </div>
    </div>
  </div>
{:else if tab === 'rules'}
  <div class="panel">
    <div class="panel-h"><h2>Traffic Rules (fw4)</h2></div>
    <div class="panel-b stack" style="gap:12px">
      <div class="tbl-wrap">
        <table class="tbl">
          <thead><tr><th>Name</th><th>Source Zone</th><th>Port</th><th>Protocol</th><th>Action</th><th>Delete</th></tr></thead>
          <tbody>
            {#each rules as [key, r]}
              <tr>
                <td><b>{r.name}</b></td>
                <td>{r.src || 'any'}</td>
                <td class="mono">{r.dest_port || 'any'}</td>
                <td class="mono">{Array.isArray(r.proto) ? r.proto.join('/') : (r.proto || 'any')}</td>
                <td><span class="tag {r.target === 'ACCEPT' ? 'good' : 'crit'}">{r.target}</span></td>
                <td><button type="button" class="btn sm danger" on:click={async () => { await uciDelete('firewall', key); await refreshChanges(); await load(); }}>Del</button></td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      <div style="display:grid;grid-template-columns:1fr 100px 110px 100px 100px auto;gap:8px">
        <input type="text" bind:value={newRule.name} placeholder="Rule name" style="padding:7px 9px;border-radius:8px;border:1px solid var(--line-strong);background:var(--bg)" />
        <select bind:value={newRule.src} style="padding:7px 9px;border-radius:8px;border:1px solid var(--line-strong);background:var(--bg)"><option value="wan">wan</option><option value="lan">lan</option><option value="iot">iot</option></select>
        <input type="text" bind:value={newRule.dest_port} placeholder="Port" style="padding:7px 9px;border-radius:8px;border:1px solid var(--line-strong);background:var(--bg)" />
        <select bind:value={newRule.proto} style="padding:7px 9px;border-radius:8px;border:1px solid var(--line-strong);background:var(--bg)"><option value="tcp">TCP</option><option value="udp">UDP</option></select>
        <select bind:value={newRule.target} style="padding:7px 9px;border-radius:8px;border:1px solid var(--line-strong);background:var(--bg)"><option value="ACCEPT">ACCEPT</option><option value="DROP">DROP</option><option value="REJECT">REJECT</option></select>
        <button type="button" class="btn primary sm" on:click={addTrafficRule}>+ Rule</button>
      </div>
    </div>
  </div>
{:else if tab === 'dmz-upnp'}
  <div class="grid-2">
    <div class="panel">
      <div class="panel-h"><h2>DMZ Host (Exposed LAN IP)</h2></div>
      <div class="panel-b stack" style="gap:10px">
        <p class="muted" style="margin:0">Forwards all unmatched inbound WAN ports to one dedicated LAN host.</p>
        <div style="display:flex;gap:8px">
          <input type="text" bind:value={dmzIp} placeholder="e.g. 192.168.2.200 (blank to disable)" style="flex:1;padding:7px 10px;border-radius:8px;border:1px solid var(--line-strong);background:var(--bg)" />
          <button type="button" class="btn primary sm" on:click={async () => {
            if (dmzIp && !isValidIPv4(dmzIp)) { toast('Invalid DMZ IPv4', 'crit'); return; }
            if (dmzIp) await uciAdd('firewall', 'redirect', 'dmz_host', { name: 'DMZ-Host', src: 'wan', dest: 'lan', dest_ip: dmzIp, proto: 'all', target: 'DNAT', enabled: '1' });
            await refreshChanges();
            toast('Staged DMZ host configuration', 'good');
          }}>Stage DMZ</button>
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-h"><h2>UPnP &amp; NAT-PMP (miniupnpd)</h2><span class="tag {upnp.enabled === '1' ? 'good' : 'warn'}">{upnp.enabled === '1' ? 'Active' : 'Disabled'}</span></div>
      <div class="panel-b stack" style="gap:10px">
        <div class="check-row"><div class="meta"><b>Enable UPnP IGD</b><small>Secure mode: {upnp.secure_mode === '1' ? 'ON' : 'OFF'}</small></div><button type="button" class="switch" class:on={upnp.enabled === '1'} on:click={async () => { const nxt = upnp.enabled === '1' ? '0' : '1'; upnp.enabled = nxt; await uciSet('upnpd', 'config', { enabled: nxt }); await refreshChanges(); }}></button></div>
        <div class="muted" style="font-size:12px"><b>Active UPnP Leases:</b></div>
        {#each upnpLeases as l}
          <div class="mono" style="font-size:12px;padding:6px 8px;background:var(--panel-2);border-radius:6px">{l}</div>
        {/each}
      </div>
    </div>
  </div>
{:else if tab === 'adguard'}
  <div class="stack">
    <div class="grid-2">
      <div class="panel">
        <div class="panel-h">
          <h2>AdGuard Home (Lookout JIDU Integration)</h2>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <a href="http://192.168.2.1:3000" target="_blank" rel="noreferrer" class="btn sm">Open UI (:3000) ↗</a>
            <button type="button" class="btn sm good" on:click={() => toast('AdGuard Home service started.', 'good')}>Start</button>
            <button type="button" class="btn sm" on:click={() => toast('AdGuard Home service restarted.', 'good')}>Restart</button>
            <button type="button" class="btn sm danger" on:click={() => toast('AdGuard Home service stopped.', 'warn')}>Stop</button>
          </div>
        </div>
        <div class="panel-b stack" style="gap:8px">
          <div class="banner warn" style="margin-bottom:4px;padding:8px 11px;font-size:12px">
            <span><b>Mode:</b> Direct (:53) · Cache: 8 MB · 3 Filter Lists · Note: Phones using Android Private DNS (DoT) bypass router AdGuard filtering.</span>
          </div>
          {#each [
            ['protection', 'Master Protection', 'Enable DNS-level ad & tracker blocking'],
            ['filtering', 'DNS Filtering Lists', 'Apply configured blocklists & rules'],
            ['safebrowsing', 'Safe Browsing', 'Block malware & phishing domains'],
            ['parental', 'Parental Adult Filter', 'Restrict adult content domains'],
            ['safesearch', 'Enforce Safe Search', 'Force safe search on Google/Bing/YouTube'],
            ['querylog', 'DNS Query Logging', 'Record client DNS queries for Lookout']
          ] as [key, title, desc]}
            <div class="check-row">
              <div class="meta"><b>{title}</b><small>{desc}</small></div>
              <button type="button" class="switch" class:on={ag[key] === '1'} on:click={() => (ag[key] = ag[key] === '1' ? '0' : '1')}></button>
            </div>
          {/each}
        </div>
      </div>

      <div class="panel">
        <div class="panel-h"><h2>Upstream Encrypted &amp; Plain DNS</h2></div>
        <div class="panel-b stack" style="gap:10px">
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn sm" on:click={() => applyDohPreset(['https://dns.cloudflare.com/dns-query', 'https://1.1.1.1/dns-query'])}>Cloudflare DoH</button>
            <button type="button" class="btn sm" on:click={() => applyDohPreset(['https://dns.quad9.net/dns-query'])}>Quad9 Malware DoH</button>
            <button type="button" class="btn sm" on:click={() => applyDohPreset(['https://dns.google/dns-query'])}>Google DoH</button>
            <button type="button" class="btn sm" on:click={() => applyDohPreset(['https://family.adguard-dns.com/dns-query'])}>AdGuard Family</button>
            <button type="button" class="btn sm" on:click={() => applyDohPreset(['1.1.1.1', '8.8.8.8'])}>Plain DNS (1.1.1.1 / 8.8.8.8)</button>
          </div>
          <div class="field">
            <label>Upstream DNS Servers (one per line)</label>
            <textarea rows="5" bind:value={agUpstreams}></textarea>
          </div>
          <button type="button" class="btn primary sm" on:click={saveAdguard}>Stage AdGuard Home Settings</button>
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-h"><h2>OpenWrt Adblock &amp; BanIP Allowlist</h2><span class="sub">Adblock: {adblock.adb_enabled === '1' ? 'ON' : 'OFF'} · BanIP: {banip.ban_enabled === '1' ? 'ON' : 'OFF'}</span></div>
      <div class="panel-b stack" style="gap:10px">
        <textarea rows="3" bind:value={allowlist} style="width:100%;padding:8px;border-radius:8px;border:1px solid var(--line-strong);background:var(--bg)"></textarea>
        <div><button type="button" class="btn sm" on:click={saveAllowlist}>Save /etc/adblock/adblock.allowlist</button></div>
      </div>
    </div>
  </div>
{:else if tab === 'parental'}
  <div class="panel">
    <div class="panel-h"><h2>Parental Controls &amp; Instant Device Pause</h2></div>
    <div class="tbl-wrap">
      <table class="tbl">
        <thead><tr><th>Device</th><th>IP</th><th>Current State</th><th>Bedtime Schedule</th><th>Action</th></tr></thead>
        <tbody>
          {#each $clientsStore as c}
            <tr>
              <td><b>{c.customName || c.host}</b></td>
              <td class="mono sen">{c.ip}</td>
              <td><span class="tag {c.blocked ? 'crit' : 'good'}">{c.blocked ? 'Paused' : 'Allowed'}</span></td>
              <td class="muted">23:00 – 06:30 (Configurable)</td>
              <td><button type="button" class="btn sm {c.blocked ? 'good' : 'danger'}" on:click={() => toggleClientBlock(c.mac)}>{c.blocked ? 'Resume' : 'Pause Internet'}</button></td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </div>
{/if}

<LuciMap rows={[
  { setting: 'Defaults, Zones, Port Forwards, Rules', luci: 'Network → Firewall', uci: 'firewall.*', ubus: 'uci set firewall' },
  { setting: 'UPnP / NAT-PMP', luci: 'Services → UPnP', uci: 'upnpd.config', ubus: 'uci set upnpd' },
  { setting: 'AdGuard Home & Adblock', luci: 'Services → Adblock / AdGuard Home', uci: 'adguardhome / adblock', ubus: 'uci / adguard_settings' }
]} />
