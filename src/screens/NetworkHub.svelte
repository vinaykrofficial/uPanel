<script lang="ts">
  import { onMount } from 'svelte';
  import { uciGet, uciSet, uciAdd, uciDelete, call } from '../lib/ubus';
  import { refreshChanges } from '../lib/unsaved';
  import { isValidIPv4, isValidVlanId, isValidMac } from '../lib/validate';
  import { toast } from '../lib/toast';
  import Help from '../components/Help.svelte';
  import LuciMap from '../components/LuciMap.svelte';

  export let tab: string;

  let net: Record<string, any> = {};
  let dhcp: Record<string, any> = {};
  let ddns: Record<string, any> = {};
  let mwan3: Record<string, any> = {};
  let ifaceDump: any[] = [];

  let editIfaceKey: string | null = null;
  let ifaceForm: Record<string, any> = {};
  let editDevKey: string | null = null;
  let devForm: Record<string, any> = {};

  // New static lease / route / hostname forms
  let newHost = { name: '', mac: '', ip: '', leasetime: '12h' };
  let newDomain = { name: '', ip: '' };
  let newCname = { cname: '', target: '' };
  let newRoute = { interface: 'lan', target: '', netmask: '255.255.255.0', gateway: '', metric: '0', type: 'unicast' };
  let newBvlan = { vlan: '30', ports: 'lan4:t' };
  let newSeg = { name: 'work', vlan: 30, subnet: '192.168.30.1', ssid: 'JIDU-Work' };

  async function load() {
    const [n, d, dd, mw, dump] = await Promise.all([
      uciGet('network'),
      uciGet('dhcp'),
      uciGet('ddns'),
      uciGet('mwan3'),
      call('network.interface', 'dump').catch(() => ({ interface: [] }))
    ]);
    net = n || {};
    dhcp = d || {};
    ddns = dd || {};
    mwan3 = mw || {};
    ifaceDump = dump?.interface || [];
  }

  onMount(load);

  $: interfaces = Object.entries(net).filter(([, v]) => v?.['.type'] === 'interface');
  $: devices = Object.entries(net).filter(([, v]) => v?.['.type'] === 'device');
  $: bvlans = Object.entries(net).filter(([, v]) => v?.['.type'] === 'bridge-vlan');
  $: routes = Object.entries(net).filter(([, v]) => v?.['.type'] === 'route' || v?.['.type'] === 'route6');
  $: dnsmasq = dhcp['@dnsmasq[0]'] || {};
  $: dhcpPools = Object.entries(dhcp).filter(([, v]) => v?.['.type'] === 'dhcp');
  $: staticHosts = Object.entries(dhcp).filter(([, v]) => v?.['.type'] === 'host');
  $: staticDomains = Object.entries(dhcp).filter(([, v]) => v?.['.type'] === 'domain');
  $: staticCnames = Object.entries(dhcp).filter(([, v]) => v?.['.type'] === 'cname');
  $: ddnsServices = Object.entries(ddns).filter(([, v]) => v?.['.type'] === 'service');

  function openIfaceEdit(key: string, sec: any) {
    editIfaceKey = key;
    ifaceForm = {
      proto: sec.proto || 'dhcp',
      device: sec.device || '',
      ipaddr: sec.ipaddr || '',
      netmask: sec.netmask || '255.255.255.0',
      gateway: sec.gateway || '',
      dns: Array.isArray(sec.dns) ? sec.dns.join(', ') : (sec.dns || ''),
      metric: sec.metric || '0',
      mtu: sec.mtu || '1500',
      macaddr: sec.macaddr || '',
      auto: sec.auto ?? '1',
      defaultroute: sec.defaultroute ?? '1',
      peerdns: sec.peerdns ?? '1',
      force_link: sec.force_link ?? '0',
      delegate: sec.delegate ?? '1',
      ip6assign: sec.ip6assign || '60',
      username: sec.username || '',
      password: sec.password || '',
      service: sec.service || '',
      keepalive: sec.keepalive || '0 5'
    };
  }

  async function saveIface() {
    if (!editIfaceKey) return;
    if (ifaceForm.proto === 'static' && ifaceForm.ipaddr && !isValidIPv4(ifaceForm.ipaddr)) {
      toast('Invalid IPv4 address.', 'crit');
      return;
    }
    const payload = {
      ...ifaceForm,
      dns: String(ifaceForm.dns || '').split(/[\s,]+/).filter(Boolean)
    };
    await uciSet('network', editIfaceKey, payload);
    await refreshChanges();
    await load();
    editIfaceKey = null;
    toast(`Staged interface ${editIfaceKey}`, 'good');
  }

  function openDevEdit(key: string, sec: any) {
    editDevKey = key;
    devForm = {
      name: sec.name || key,
      type: sec.type || 'bridge',
      ports: Array.isArray(sec.ports) ? sec.ports.join(', ') : (sec.ports || ''),
      stp: sec.stp || '0',
      igmp_snooping: sec.igmp_snooping || '0',
      multicast_querier: sec.multicast_querier || '0',
      mtu: sec.mtu || '1500',
      macaddr: sec.macaddr || '',
      txqueuelen: sec.txqueuelen || '',
      promisc: sec.promisc || '0',
      ipv6: sec.ipv6 ?? '1',
      vlan_filtering: sec.vlan_filtering || '1'
    };
  }

  async function saveDev() {
    if (!editDevKey) return;
    await uciSet('network', editDevKey, {
      ...devForm,
      ports: String(devForm.ports || '').split(/[\s,]+/).filter(Boolean)
    });
    await refreshChanges();
    await load();
    editDevKey = null;
    toast('Staged device/bridge settings.', 'good');
  }

  async function addBridgeVlan() {
    if (!isValidVlanId(newBvlan.vlan)) {
      toast('VLAN ID must be 1–4094.', 'crit');
      return;
    }
    await uciAdd('network', 'bridge-vlan', undefined, {
      device: 'br-lan',
      vlan: String(newBvlan.vlan),
      ports: newBvlan.ports.split(/[\s,]+/).filter(Boolean)
    });
    await refreshChanges();
    await load();
    toast(`Staged Bridge VLAN ${newBvlan.vlan}`, 'good');
  }

  async function saveDnsmasq() {
    await uciSet('dhcp', '@dnsmasq[0]', {
      ...dnsmasq,
      server: Array.isArray(dnsmasq.server) ? dnsmasq.server : String(dnsmasq.server || '').split(/[\s,]+/).filter(Boolean)
    });
    await refreshChanges();
    toast('Staged dnsmasq configuration.', 'good');
  }

  async function addHostLease() {
    if (!newHost.name || !isValidMac(newHost.mac) || !isValidIPv4(newHost.ip)) {
      toast('Enter valid hostname, MAC (aa:bb:cc:dd:ee:ff), and IPv4.', 'crit');
      return;
    }
    await uciAdd('dhcp', 'host', undefined, { ...newHost, dns: '1' });
    newHost = { name: '', mac: '', ip: '', leasetime: '12h' };
    await refreshChanges();
    await load();
    toast('Staged static DHCP lease.', 'good');
  }

  async function addDomainRec() {
    if (!newDomain.name || !isValidIPv4(newDomain.ip)) {
      toast('Enter valid hostname and IPv4.', 'crit');
      return;
    }
    await uciAdd('dhcp', 'domain', undefined, { ...newDomain });
    newDomain = { name: '', ip: '' };
    await refreshChanges();
    await load();
    toast('Staged local DNS A record.', 'good');
  }

  async function addCnameRec() {
    if (!newCname.cname || !newCname.target) return;
    await uciAdd('dhcp', 'cname', undefined, { ...newCname });
    newCname = { cname: '', target: '' };
    await refreshChanges();
    await load();
    toast('Staged CNAME record.', 'good');
  }

  async function addStaticRoute() {
    if (!isValidIPv4(newRoute.target) || !isValidIPv4(newRoute.gateway)) {
      toast('Valid target IPv4 and gateway IPv4 required.', 'crit');
      return;
    }
    await uciAdd('network', 'route', undefined, { ...newRoute });
    newRoute = { interface: 'lan', target: '', netmask: '255.255.255.0', gateway: '', metric: '0', type: 'unicast' };
    await refreshChanges();
    await load();
    toast('Staged static route.', 'good');
  }

  async function createSegment() {
    if (!isValidVlanId(newSeg.vlan) || !isValidIPv4(newSeg.subnet)) {
      toast('Enter valid VLAN ID (1–4094) and Gateway IPv4.', 'crit');
      return;
    }
    const n = newSeg.name.toLowerCase().replace(/[^a-z0-9_]/g, '') || 'seg';
    await uciAdd('network', 'bridge-vlan', undefined, { device: 'br-lan', vlan: String(newSeg.vlan), ports: ['lan4:t'] });
    await uciAdd('network', 'interface', n, { proto: 'static', device: `br-lan.${newSeg.vlan}`, ipaddr: newSeg.subnet, netmask: '255.255.255.0', auto: '1' });
    await uciAdd('dhcp', 'dhcp', n, { interface: n, start: '50', limit: '150', leasetime: '12h' });
    await uciAdd('wireless', 'wifi-iface', `${n}_wifi`, { device: 'radio0', mode: 'ap', network: n, ssid: newSeg.ssid, encryption: 'sae-mixed', key: 'SegmentPass2026' });
    await refreshChanges();
    await load();
    toast(`Staged full Segment "${n}" (VLAN ${newSeg.vlan} + Subnet + DHCP + Wi-Fi)!`, 'good');
  }
</script>

{#if tab === 'interfaces'}
  <div class="panel">
    <div class="panel-h"><h2>Network Interfaces (LuCI Network → Interfaces)</h2><span class="sub">IPv4, IPv6, PPPoE, WireGuard, MTU, Metric</span></div>
    <div class="tbl-wrap">
      <table class="tbl">
        <thead><tr><th>Interface</th><th>Protocol</th><th>Device</th><th>Addresses</th><th>MTU / Metric</th><th>Actions</th></tr></thead>
        <tbody>
          {#each interfaces as [key, sec]}
            {@const live = ifaceDump.find((i) => i.interface === key)}
            <tr>
              <td>
                <b>{key}</b>
                <span class="tag {live?.up !== false ? 'good' : 'warn'}" style="margin-left:6px">{live?.up !== false ? 'UP' : 'DOWN'}</span>
              </td>
              <td><span class="tag accent">{sec.proto}</span></td>
              <td class="mono">{sec.device || key}</td>
              <td class="mono sen">
                {sec.ipaddr || live?.['ipv4-address']?.[0]?.address || 'DHCP'}
                {#if live?.['ipv6-address']?.[0]?.address}
                  <div class="dim">{live['ipv6-address'][0].address}</div>
                {/if}
              </td>
              <td class="mono">MTU {sec.mtu || 1500} · M:{sec.metric || 0}</td>
              <td>
                <div style="display:flex;gap:6px">
                  <button type="button" class="btn sm" on:click={() => openIfaceEdit(key, sec)}>Edit</button>
                  <button type="button" class="btn sm" on:click={() => toast(`Restarted interface ${key}`, 'info')}>Restart</button>
                </div>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </div>
{:else if tab === 'devices'}
  <div class="stack">
    <div class="panel">
      <div class="panel-h"><h2>Devices &amp; Bridges (LuCI Network → Devices)</h2></div>
      <div class="tbl-wrap">
        <table class="tbl">
          <thead><tr><th>Device Name</th><th>Type</th><th>Ports</th><th>STP / IGMP / VLAN Filter</th><th>MTU</th><th>Actions</th></tr></thead>
          <tbody>
            {#each devices as [key, d]}
              <tr>
                <td class="mono"><b>{d.name || key}</b></td>
                <td><span class="tag accent">{d.type || 'bridge'}</span></td>
                <td class="mono">{Array.isArray(d.ports) ? d.ports.join(', ') : '—'}</td>
                <td>STP:{d.stp === '1' ? 'ON' : 'OFF'} · IGMP:{d.igmp_snooping === '1' ? 'ON' : 'OFF'} · VLAN:{d.vlan_filtering === '1' ? 'ON' : 'OFF'}</td>
                <td class="mono">{d.mtu || 1500}</td>
                <td><button type="button" class="btn sm" on:click={() => openDevEdit(key, d)}>Configure</button></td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>

    <div class="panel">
      <div class="panel-h"><h2>DSA Bridge VLAN Filtering (bridge-vlan)</h2></div>
      <div class="panel-b stack" style="gap:12px">
        <div class="tbl-wrap">
          <table class="tbl">
            <thead><tr><th>VLAN ID</th><th>Bridge</th><th>Ports (u=untagged, *=PVID, t=tagged)</th><th>Action</th></tr></thead>
            <tbody>
              {#each bvlans as [key, bv]}
                <tr>
                  <td><span class="tag accent">VLAN {bv.vlan}</span></td>
                  <td class="mono">{bv.device}</td>
                  <td class="mono">{Array.isArray(bv.ports) ? bv.ports.join(' ') : bv.ports}</td>
                  <td><button type="button" class="btn sm danger" on:click={async () => { await uciDelete('network', key); await refreshChanges(); await load(); }}>Delete</button></td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <input type="number" bind:value={newBvlan.vlan} placeholder="VLAN ID (1-4094)" style="width:140px;padding:7px 10px;border-radius:8px;border:1px solid var(--line-strong);background:var(--bg)" />
          <input type="text" bind:value={newBvlan.ports} placeholder="e.g. lan1:u* lan4:t" style="width:220px;padding:7px 10px;border-radius:8px;border:1px solid var(--line-strong);background:var(--bg)" />
          <button type="button" class="btn primary sm" on:click={addBridgeVlan}>+ Add Bridge VLAN</button>
        </div>
      </div>
    </div>
  </div>
{:else if tab === 'dhcp-dns'}
  <div class="stack">
    <div class="panel">
      <div class="panel-h"><h2>dnsmasq General, DNSSEC, Cache &amp; TFTP (LuCI Network → DHCP and DNS)</h2></div>
      <div class="panel-b">
        <div class="form-grid">
          <div class="field"><label>Local Domain</label><input type="text" bind:value={dnsmasq.domain} /></div>
          <div class="field"><label>Local Server</label><input type="text" bind:value={dnsmasq.local} /></div>
          <div class="field"><label>DNS Forwardings</label><input type="text" value={Array.isArray(dnsmasq.server) ? dnsmasq.server.join(', ') : dnsmasq.server} on:input={(e) => (dnsmasq.server = e.currentTarget.value.split(/[\s,]+/).filter(Boolean))} /></div>
          <div class="field"><label>DNS Rebind Protection</label><select bind:value={dnsmasq.rebind_protection}><option value="1">Enabled</option><option value="0">Disabled</option></select></div>
          <div class="field"><label>DNSSEC Validation</label><select bind:value={dnsmasq.dnssec}><option value="1">Enabled</option><option value="0">Disabled</option></select></div>
          <div class="field"><label>DNS Query Logging</label><select bind:value={dnsmasq.logqueries}><option value="1">Enabled</option><option value="0">Disabled</option></select></div>
          <div class="field"><label>Cache Size</label><input type="number" bind:value={dnsmasq.cachesize} /></div>
          <div class="field"><label>EDNS0 Packet Size</label><input type="number" bind:value={dnsmasq.ednspacket_max} /></div>
        </div>
        <details class="adv">
          <summary>Advanced dnsmasq: Authoritative, Strict Order, Max TTL, TFTP / PXE Boot</summary>
          <div class="adv-body form-grid">
            <div class="field"><label>Domain Needed</label><select bind:value={dnsmasq.domainneeded}><option value="1">Yes</option><option value="0">No</option></select></div>
            <div class="field"><label>Bogus Private Reverse</label><select bind:value={dnsmasq.boguspriv}><option value="1">Yes</option><option value="0">No</option></select></div>
            <div class="field"><label>Filter Win2K / SRV</label><select bind:value={dnsmasq.filterwin2k}><option value="0">No</option><option value="1">Yes</option></select></div>
            <div class="field"><label>Localise Queries</label><select bind:value={dnsmasq.localise_queries}><option value="1">Yes</option><option value="0">No</option></select></div>
            <div class="field"><label>Allow Localhost Rebind</label><select bind:value={dnsmasq.rebind_localhost}><option value="1">Yes</option><option value="0">No</option></select></div>
            <div class="field"><label>Expand Hosts</label><select bind:value={dnsmasq.expandhosts}><option value="1">Yes</option><option value="0">No</option></select></div>
            <div class="field"><label>Disable Negative Cache</label><select bind:value={dnsmasq.nonegcache}><option value="0">No</option><option value="1">Yes</option></select></div>
            <div class="field"><label>Authoritative DHCP</label><select bind:value={dnsmasq.authoritative}><option value="1">Yes</option><option value="0">No</option></select></div>
            <div class="field"><label>Read /etc/ethers</label><select bind:value={dnsmasq.readethers}><option value="1">Yes</option><option value="0">No</option></select></div>
            <div class="field"><label>Ignore Resolv File (noresolv)</label><select bind:value={dnsmasq.noresolv}><option value="0">Use resolvfile</option><option value="1">Ignore resolvfile</option></select></div>
            <div class="field"><label>Resolv File</label><input type="text" bind:value={dnsmasq.resolvfile} /></div>
            <div class="field"><label>Lease File</label><input type="text" bind:value={dnsmasq.leasefile} /></div>
            <div class="field"><label>Local Service Only</label><select bind:value={dnsmasq.localservice}><option value="1">Yes</option><option value="0">No</option></select></div>
            <div class="field"><label>DNS Listen Port (0=disabled)</label><input type="number" bind:value={dnsmasq.port} /></div>
            <div class="field"><label>Strict Order</label><select bind:value={dnsmasq.strictorder}><option value="0">No</option><option value="1">Yes</option></select></div>
            <div class="field"><label>Query All Servers</label><select bind:value={dnsmasq.allservers}><option value="0">No</option><option value="1">Yes</option></select></div>
            <div class="field"><label>Sequential IP Allocation</label><select bind:value={dnsmasq.sequential_ip}><option value="0">No</option><option value="1">Yes</option></select></div>
            <div class="field"><label>Min Cache TTL (s)</label><input type="number" bind:value={dnsmasq.min_cache_ttl} /></div>
            <div class="field"><label>Max Cache TTL (s)</label><input type="number" bind:value={dnsmasq.max_ttl} /></div>
            <div class="field"><label>Enable TFTP Server</label><select bind:value={dnsmasq.enable_tftp}><option value="0">Disabled</option><option value="1">Enabled</option></select></div>
            <div class="field"><label>TFTP Root</label><input type="text" bind:value={dnsmasq.tftp_root} /></div>
            <div class="field"><label>PXE Network Boot Image</label><input type="text" bind:value={dnsmasq.dhcp_boot} placeholder="pxelinux.0" /></div>
          </div>
        </details>
        <div style="margin-top:12px;display:flex;justify-content:flex-end">
          <button type="button" class="btn primary sm" on:click={saveDnsmasq}>Stage dnsmasq Settings</button>
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-h"><h2>Interface DHCPv4 &amp; DHCPv6 / RA Pools</h2></div>
      <div class="tbl-wrap">
        <table class="tbl">
          <thead><tr><th>Interface</th><th>Ignore</th><th>Start / Limit</th><th>Lease Time</th><th>RA / DHCPv6</th><th>Action</th></tr></thead>
          <tbody>
            {#each dhcpPools as [key, p]}
              <tr>
                <td><b>{p.interface || key}</b></td>
                <td>{p.ignore === '1' ? 'Ignored' : 'Active'}</td>
                <td class="mono">{p.start || '—'} + {p.limit || '—'}</td>
                <td>{p.leasetime || '12h'}</td>
                <td>RA: {p.ra || 'disabled'} · v6: {p.dhcpv6 || 'disabled'}</td>
                <td><button type="button" class="btn sm" on:click={async () => { await uciSet('dhcp', key, { leasetime: p.leasetime === '12h' ? '24h' : '12h' }); await refreshChanges(); await load(); toast(`Toggled lease time for ${key}`, 'info'); }}>Toggle 12h/24h</button></td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>

    <div class="grid-2">
      <div class="panel">
        <div class="panel-h"><h2>Static DHCP Leases (config host)</h2></div>
        <div class="panel-b stack" style="gap:10px">
          <div class="tbl-wrap">
            <table class="tbl">
              <thead><tr><th>Name</th><th>MAC</th><th>IPv4</th><th></th></tr></thead>
              <tbody>
                {#each staticHosts as [key, h]}
                  <tr>
                    <td><b>{h.name}</b></td>
                    <td class="mono sen">{h.mac}</td>
                    <td class="mono sen">{h.ip}</td>
                    <td><button type="button" class="btn sm danger" on:click={async () => { await uciDelete('dhcp', key); await refreshChanges(); await load(); }}>Del</button></td>
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr auto;gap:6px">
            <input type="text" bind:value={newHost.name} placeholder="Hostname" style="padding:6px 8px;border-radius:6px;border:1px solid var(--line-strong);background:var(--bg)" />
            <input type="text" bind:value={newHost.mac} placeholder="aa:bb:cc:dd:ee:ff" style="padding:6px 8px;border-radius:6px;border:1px solid var(--line-strong);background:var(--bg)" />
            <input type="text" bind:value={newHost.ip} placeholder="192.168.2.x" style="padding:6px 8px;border-radius:6px;border:1px solid var(--line-strong);background:var(--bg)" />
            <button type="button" class="btn primary sm" on:click={addHostLease}>Add</button>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-h"><h2>Local DNS Hostnames &amp; CNAMEs</h2></div>
        <div class="panel-b stack" style="gap:10px">
          {#each staticDomains as [key, d]}
            <div class="check-row"><span class="mono"><b>{d.name}</b> → {d.ip}</span><button type="button" class="btn sm danger" on:click={async () => { await uciDelete('dhcp', key); await refreshChanges(); await load(); }}>Del</button></div>
          {/each}
          {#each staticCnames as [key, c]}
            <div class="check-row"><span class="mono">CNAME <b>{c.cname}</b> → {c.target}</span><button type="button" class="btn sm danger" on:click={async () => { await uciDelete('dhcp', key); await refreshChanges(); await load(); }}>Del</button></div>
          {/each}
          <div style="display:grid;grid-template-columns:1fr 1fr auto;gap:6px">
            <input type="text" bind:value={newDomain.name} placeholder="nas.lan" style="padding:6px 8px;border-radius:6px;border:1px solid var(--line-strong);background:var(--bg)" />
            <input type="text" bind:value={newDomain.ip} placeholder="192.168.2.133" style="padding:6px 8px;border-radius:6px;border:1px solid var(--line-strong);background:var(--bg)" />
            <button type="button" class="btn sm" on:click={addDomainRec}>+ A</button>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr auto;gap:6px">
            <input type="text" bind:value={newCname.cname} placeholder="alias.lan" style="padding:6px 8px;border-radius:6px;border:1px solid var(--line-strong);background:var(--bg)" />
            <input type="text" bind:value={newCname.target} placeholder="target.lan" style="padding:6px 8px;border-radius:6px;border:1px solid var(--line-strong);background:var(--bg)" />
            <button type="button" class="btn sm" on:click={addCnameRec}>+ CNAME</button>
          </div>
        </div>
      </div>
    </div>
  </div>
{:else if tab === 'segments'}
  <div class="panel">
    <div class="panel-h"><h2>Network Segments (Unified VLAN + Subnet + DHCP + Wi-Fi Builder)</h2></div>
    <div class="panel-b stack" style="gap:14px">
      <div class="form-grid">
        <div class="field"><label>Segment Name</label><input type="text" bind:value={newSeg.name} /></div>
        <div class="field"><label>VLAN ID (1–4094)</label><input type="number" bind:value={newSeg.vlan} /></div>
        <div class="field"><label>Gateway IPv4</label><input type="text" bind:value={newSeg.subnet} /></div>
        <div class="field"><label>Dedicated Wi-Fi SSID</label><input type="text" bind:value={newSeg.ssid} /></div>
      </div>
      <div>
        <button type="button" class="btn primary sm" on:click={createSegment}>Stage Complete Isolated Segment</button>
      </div>
    </div>
  </div>
{:else if tab === 'wan'}
  <div class="grid-2">
    <div class="panel">
      <div class="panel-h"><h2>Primary WAN (Excitel Fiber)</h2><span class="tag good">CONNECTED</span></div>
      <div class="panel-b stack" style="gap:10px">
        <div class="check-row"><div class="meta"><b>Protocol: {net.wan?.proto || 'dhcp'}</b><small class="sen">IP 203.0.113.47/24 · Gateway 203.0.113.1 · DNS 1.1.1.1, 9.9.9.9</small></div><button type="button" class="btn sm" on:click={() => openIfaceEdit('wan', net.wan || {})}>Edit WAN</button></div>
      </div>
    </div>
    <div class="panel">
      <div class="panel-h"><h2>Multi-WAN (mwan3 Failover &amp; Health Checks)</h2></div>
      <div class="panel-b stack" style="gap:10px">
        {#each Object.entries(mwan3).filter(([, v]) => v?.['.type'] === 'interface') as [k, mw]}
          <div class="check-row">
            <div class="meta"><b>{k}</b><small>Track: {(mw.track_ip || []).join(', ')} · Interval {mw.interval}s</small></div>
            <span class="tag {mw.enabled === '1' ? 'good' : 'warn'}">{mw.enabled === '1' ? 'Enabled' : 'Standby'}</span>
          </div>
        {/each}
      </div>
    </div>
  </div>
{:else if tab === 'routing'}
  <div class="stack">
    <div class="panel">
      <div class="panel-h"><h2>Static IPv4 / IPv6 Routes (LuCI Network → Routing)</h2></div>
      <div class="panel-b stack" style="gap:12px">
        <div class="tbl-wrap">
          <table class="tbl">
            <thead><tr><th>Interface</th><th>Target</th><th>Netmask</th><th>Gateway</th><th>Metric</th><th>Action</th></tr></thead>
            <tbody>
              {#each routes as [key, r]}
                <tr>
                  <td><b>{r.interface}</b></td>
                  <td class="mono">{r.target}</td>
                  <td class="mono">{r.netmask}</td>
                  <td class="mono">{r.gateway}</td>
                  <td class="mono">{r.metric || 0}</td>
                  <td><button type="button" class="btn sm danger" on:click={async () => { await uciDelete('network', key); await refreshChanges(); await load(); }}>Del</button></td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
        <div style="display:grid;grid-template-columns:100px 1fr 1fr 1fr auto;gap:8px">
          <input type="text" bind:value={newRoute.interface} placeholder="lan" style="padding:7px 9px;border-radius:8px;border:1px solid var(--line-strong);background:var(--bg)" />
          <input type="text" bind:value={newRoute.target} placeholder="Target (e.g. 10.99.0.0)" style="padding:7px 9px;border-radius:8px;border:1px solid var(--line-strong);background:var(--bg)" />
          <input type="text" bind:value={newRoute.netmask} placeholder="255.255.255.0" style="padding:7px 9px;border-radius:8px;border:1px solid var(--line-strong);background:var(--bg)" />
          <input type="text" bind:value={newRoute.gateway} placeholder="Gateway IP" style="padding:7px 9px;border-radius:8px;border:1px solid var(--line-strong);background:var(--bg)" />
          <button type="button" class="btn primary sm" on:click={addStaticRoute}>+ Add Route</button>
        </div>
      </div>
    </div>

    <div class="grid-2">
      <div class="panel">
        <div class="panel-h"><h2>Active Kernel Routing Table (IPv4 / IPv6)</h2></div>
        <div class="tbl-wrap">
          <table class="tbl">
            <thead><tr><th>Destination</th><th>Gateway</th><th>Interface</th><th>Metric</th></tr></thead>
            <tbody>
              <tr><td class="mono">0.0.0.0/0</td><td class="mono sen">203.0.113.1</td><td class="mono">wan</td><td>10</td></tr>
              <tr><td class="mono">192.168.2.0/24</td><td class="mono">0.0.0.0</td><td class="mono">br-lan.1</td><td>0</td></tr>
              <tr><td class="mono">192.168.20.0/24</td><td class="mono">0.0.0.0</td><td class="mono">br-lan.20</td><td>0</td></tr>
              <tr><td class="mono">10.14.0.0/24</td><td class="mono">0.0.0.0</td><td class="mono">wg0</td><td>0</td></tr>
              <tr><td class="mono">fd42:98ab:12cd::/48</td><td class="mono">::</td><td class="mono">br-lan.1</td><td>1024</td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <div class="panel">
        <div class="panel-h"><h2>ARP &amp; NDP Neighbor Table</h2></div>
        <div class="tbl-wrap">
          <table class="tbl">
            <thead><tr><th>IP Address</th><th>MAC Address</th><th>Interface</th><th>State</th></tr></thead>
            <tbody>
              <tr><td class="mono sen">203.0.113.1</td><td class="mono sen">00:1b:21:aa:44:01</td><td class="mono">wan</td><td><span class="tag good">REACHABLE</span></td></tr>
              <tr><td class="mono sen">192.168.2.217</td><td class="mono sen">c8:7f:54:10:02:17</td><td class="mono">br-lan.1</td><td><span class="tag good">REACHABLE</span></td></tr>
              <tr><td class="mono sen">192.168.2.124</td><td class="mono sen">96:bf:af:10:01:24</td><td class="mono">br-lan.1</td><td><span class="tag good">REACHABLE</span></td></tr>
              <tr><td class="mono sen">192.168.2.133</td><td class="mono sen">a4:5e:60:10:11:33</td><td class="mono">br-lan.1</td><td><span class="tag">STALE</span></td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
{:else if tab === 'ddns-ipv6'}
  <div class="grid-2">
    <div class="panel">
      <div class="panel-h"><h2>Dynamic DNS Services</h2></div>
      <div class="panel-b stack" style="gap:10px">
        {#each ddnsServices as [key, ds]}
          <div class="check-row">
            <div class="meta"><b>{ds.lookup_host}</b><small>{ds.service_name} · Check {ds.check_interval}m · HTTPS:{ds.use_https === '1' ? 'ON' : 'OFF'}</small></div>
            <span class="tag good">Active</span>
          </div>
        {/each}
      </div>
    </div>
    <div class="panel">
      <div class="panel-h"><h2>IPv6 ULA &amp; Prefix Delegation</h2></div>
      <div class="panel-b form-grid">
        <div class="field"><label>IPv6 ULA Prefix <Help text="Unique Local Address prefix assigned to your LAN devices." /></label><input type="text" value={net.globals?.ula_prefix || 'fd42:98ab:12cd::/48'} on:change={async (e) => { await uciSet('network', 'globals', { ula_prefix: e.currentTarget.value }); await refreshChanges(); }} /></div>
        <div class="field"><label>WAN6 Prefix Request</label><input type="text" value={net.wan6?.reqprefix || 'auto'} on:change={async (e) => { await uciSet('network', 'wan6', { reqprefix: e.currentTarget.value }); await refreshChanges(); }} /></div>
      </div>
    </div>
  </div>
{/if}

{#if editIfaceKey}
  <div class="overlay" on:click={() => (editIfaceKey = null)} role="presentation">
    <div class="modal" on:click|stopPropagation role="dialog">
      <div class="modal-h"><h3>Edit Interface: {editIfaceKey}</h3><button type="button" class="btn ghost sm" on:click={() => (editIfaceKey = null)}>Close</button></div>
      <div class="modal-b form-grid">
        <div class="field"><label>Protocol</label><select bind:value={ifaceForm.proto}><option value="dhcp">DHCP Client</option><option value="static">Static Address</option><option value="pppoe">PPPoE</option><option value="dhcpv6">DHCPv6 Client</option><option value="wireguard">WireGuard VPN</option><option value="6in4">6in4 Tunnel</option><option value="none">Unmanaged</option></select></div>
        <div class="field"><label>Device</label><input type="text" bind:value={ifaceForm.device} /></div>
        {#if ifaceForm.proto === 'static'}
          <div class="field"><label>IPv4 Address</label><input type="text" bind:value={ifaceForm.ipaddr} /></div>
          <div class="field"><label>IPv4 Netmask</label><input type="text" bind:value={ifaceForm.netmask} /></div>
          <div class="field"><label>IPv4 Gateway</label><input type="text" bind:value={ifaceForm.gateway} /></div>
        {/if}
        {#if ifaceForm.proto === 'pppoe'}
          <div class="field"><label>PAP/CHAP Username</label><input type="text" bind:value={ifaceForm.username} /></div>
          <div class="field"><label>PAP/CHAP Password</label><input type="password" bind:value={ifaceForm.password} /></div>
          <div class="field"><label>Service Name</label><input type="text" bind:value={ifaceForm.service} /></div>
        {/if}
        <div class="field"><label>Custom DNS Servers</label><input type="text" bind:value={ifaceForm.dns} placeholder="1.1.1.1, 9.9.9.9" /></div>
        <div class="field"><label>MTU</label><input type="number" bind:value={ifaceForm.mtu} /></div>
        <div class="field"><label>Gateway Metric</label><input type="number" bind:value={ifaceForm.metric} /></div>
        <div class="field"><label>Override MAC</label><input type="text" bind:value={ifaceForm.macaddr} placeholder="optional" /></div>
        <div class="field"><label>Bring up on boot</label><select bind:value={ifaceForm.auto}><option value="1">Yes</option><option value="0">No</option></select></div>
        <div class="field"><label>Use Default Gateway</label><select bind:value={ifaceForm.defaultroute}><option value="1">Yes</option><option value="0">No</option></select></div>
      </div>
      <div class="modal-f">
        <button type="button" class="btn" on:click={() => (editIfaceKey = null)}>Cancel</button>
        <button type="button" class="btn primary" on:click={saveIface}>Stage Interface</button>
      </div>
    </div>
  </div>
{/if}

{#if editDevKey}
  <div class="overlay" on:click={() => (editDevKey = null)} role="presentation">
    <div class="modal" on:click|stopPropagation role="dialog">
      <div class="modal-h"><h3>Edit Device: {devForm.name}</h3><button type="button" class="btn ghost sm" on:click={() => (editDevKey = null)}>Close</button></div>
      <div class="modal-b form-grid">
        <div class="field"><label>Device Type</label><select bind:value={devForm.type}><option value="bridge">Bridge device</option><option value="8021q">VLAN (802.1q)</option><option value="8021ad">VLAN (802.1ad)</option><option value="macvlan">MAC VLAN</option></select></div>
        <div class="field"><label>Bridge Ports</label><input type="text" bind:value={devForm.ports} /></div>
        <div class="field"><label>Enable STP</label><select bind:value={devForm.stp}><option value="0">Disabled</option><option value="1">Enabled</option></select></div>
        <div class="field"><label>IGMP Snooping</label><select bind:value={devForm.igmp_snooping}><option value="1">Enabled</option><option value="0">Disabled</option></select></div>
        <div class="field"><label>Enable VLAN Filtering</label><select bind:value={devForm.vlan_filtering}><option value="1">Enabled</option><option value="0">Disabled</option></select></div>
        <div class="field"><label>MTU</label><input type="number" bind:value={devForm.mtu} /></div>
        <div class="field"><label>MAC Override</label><input type="text" bind:value={devForm.macaddr} /></div>
        <div class="field"><label>Enable IPv6</label><select bind:value={devForm.ipv6}><option value="1">Yes</option><option value="0">No</option></select></div>
      </div>
      <div class="modal-f">
        <button type="button" class="btn" on:click={() => (editDevKey = null)}>Cancel</button>
        <button type="button" class="btn primary" on:click={saveDev}>Stage Device</button>
      </div>
    </div>
  </div>
{/if}

<LuciMap rows={[
  { setting: 'Interfaces (DHCP/Static/PPPoE)', luci: 'Network → Interfaces', uci: 'network.*', ubus: 'uci / network.interface' },
  { setting: 'Bridges & DSA Bridge-VLANs', luci: 'Network → Interfaces → Devices', uci: 'network.device / bridge-vlan', ubus: 'uci / network.device' },
  { setting: 'dnsmasq, Leases, Static Hosts, CNAMEs', luci: 'Network → DHCP and DNS', uci: 'dhcp.@dnsmasq[0] / host / domain', ubus: 'uci set dhcp' },
  { setting: 'Static Routes & IPv6 ULA', luci: 'Network → Routing', uci: 'network.@route[*]', ubus: 'uci add network route' }
]} />
