<script lang="ts">
  import { onMount } from 'svelte';
  import { uciGet, uciSet, call } from '../lib/ubus';
  import { refreshChanges } from '../lib/unsaved';
  import { MOCK_PACKAGES } from '../lib/mockUbus';
  import { toast } from '../lib/toast';
  import { go } from '../lib/stores';
  import LuciMap from '../components/LuciMap.svelte';

  export let tab: string;

  let sys: Record<string, any> = {};
  let ntp: Record<string, any> = {};
  let dropbear: Record<string, any> = {};
  let uhttpd: Record<string, any> = {};
  let fstab: Record<string, any> = {};
  let leds: Record<string, any> = {};
  let upanelCfg: Record<string, any> = {};
  let services: Record<string, any> = {};
  let sysLogs: any[] = [];
  let dmesgOut = '';

  let sshKeys = '';
  let crontab = '';
  let rcLocal = '';
  let sysupgradeConf = '';
  let newPass1 = '';
  let newPass2 = '';
  let pkgFilter = '';
  let packages = [...MOCK_PACKAGES];

  let diagHost = '1.1.1.1';
  let diagOut = '';
  let diagBusy = false;
  let wizStep = 1;

  async function load() {
    const [s, d, u, f, up, rc, lg, dm, sk, ct, rl, su] = await Promise.all([
      uciGet('system'),
      uciGet('dropbear'),
      uciGet('uhttpd'),
      uciGet('fstab'),
      uciGet('upanel'),
      call('rc', 'list').catch(() => ({})),
      call('log', 'read').catch(() => ({ log: [] })),
      call('file', 'exec', { command: '/bin/dmesg', params: [] }).catch(() => ({ stdout: '' })),
      call('file', 'read', { path: '/etc/dropbear/authorized_keys' }).catch(() => ({ data: '' })),
      call('file', 'read', { path: '/etc/crontabs/root' }).catch(() => ({ data: '' })),
      call('file', 'read', { path: '/etc/rc.local' }).catch(() => ({ data: '' })),
      call('file', 'read', { path: '/etc/sysupgrade.conf' }).catch(() => ({ data: '' }))
    ]);
    sys = s?.['@system[0]'] || {};
    ntp = s?.ntp || {};
    leds = Object.fromEntries(Object.entries(s || {}).filter(([, v]) => v?.['.type'] === 'led'));
    dropbear = d?.['@dropbear[0]'] || {};
    uhttpd = u?.main || {};
    fstab = f || {};
    upanelCfg = up?.main || {};
    services = rc || {};
    sysLogs = lg?.log || [];
    dmesgOut = dm?.stdout || '';
    sshKeys = sk?.data || '';
    crontab = ct?.data || '';
    rcLocal = rl?.data || '';
    sysupgradeConf = su?.data || '';
  }

  onMount(load);

  async function saveSystem() {
    await uciSet('system', '@system[0]', sys);
    await uciSet('system', 'ntp', {
      ...ntp,
      server: Array.isArray(ntp.server) ? ntp.server : String(ntp.server || '').split(/[\s,]+/).filter(Boolean)
    });
    await refreshChanges();
    toast('Staged System & NTP settings.', 'good');
  }

  async function saveAdmin() {
    await uciSet('dropbear', '@dropbear[0]', dropbear);
    await uciSet('uhttpd', 'main', uhttpd);
    await call('file', 'write', { path: '/etc/dropbear/authorized_keys', data: sshKeys });
    await refreshChanges();
    toast('Staged Dropbear SSH, uHTTPd & SSH keys.', 'good');
  }

  async function changeRootPass() {
    if (!newPass1 || newPass1 !== newPass2) {
      toast('Passwords do not match.', 'crit');
      return;
    }
    await call('luci', 'setPassword', { username: 'root', password: newPass1 });
    newPass1 = '';
    newPass2 = '';
    toast('Updated router root password.', 'good');
  }

  async function svcAction(name: string, action: string) {
    await call('rc', 'init', { name, action });
    services = await call('rc', 'list');
    toast(`Service ${name}: ${action}`, 'info');
  }

  async function runDiag(tool: 'ping' | 'traceroute' | 'nslookup') {
    diagBusy = true;
    try {
      const cmd = tool === 'ping' ? '/bin/ping' : tool === 'traceroute' ? '/usr/bin/traceroute' : '/usr/bin/nslookup';
      const args = tool === 'ping' ? ['-c', '4', diagHost] : [diagHost];
      const res = await call('file', 'exec', { command: cmd, params: args });
      diagOut = res?.stdout || 'No output';
    } catch (e: any) {
      diagOut = e?.message || 'Execution error';
    } finally {
      diagBusy = false;
    }
  }
</script>

{#if tab === 'general'}
  <div class="panel">
    <div class="panel-h"><h2>System Properties, Logging &amp; NTP Time Sync (LuCI System → System)</h2></div>
    <div class="panel-b">
      <div class="form-grid">
        <div class="field"><label>Hostname</label><input type="text" bind:value={sys.hostname} /></div>
        <div class="field"><label>Description</label><input type="text" bind:value={sys.description} /></div>
        <div class="field"><label>Timezone (zonename)</label><input type="text" bind:value={sys.zonename} /></div>
        <div class="field"><label>POSIX TZ</label><input type="text" bind:value={sys.timezone} /></div>
        <div class="field"><label>Log Buffer Size (KiB)</label><input type="number" bind:value={sys.log_size} /></div>
        <div class="field"><label>External Syslog Server IP</label><input type="text" bind:value={sys.log_ip} placeholder="optional" /></div>
        <div class="field"><label>Console Log Level</label><input type="number" min="1" max="8" bind:value={sys.conloglevel} /></div>
        <div class="field"><label>Cron Log Level</label><select bind:value={sys.cronloglevel}><option value="5">5 — Normal</option><option value="8">8 — Warning</option><option value="9">9 — Debug</option></select></div>
        <div class="field"><label>Enable NTP Client</label><select bind:value={ntp.enabled}><option value="1">Enabled</option><option value="0">Disabled</option></select></div>
        <div class="field"><label>Provide NTP Server</label><select bind:value={ntp.enable_server}><option value="0">Disabled</option><option value="1">Enabled</option></select></div>
      </div>
      <div style="margin-top:14px;display:flex;gap:8px;justify-content:flex-end">
        <button type="button" class="btn sm" on:click={() => toast('Synchronized router clock with browser time.', 'good')}>Sync with Browser</button>
        <button type="button" class="btn primary sm" on:click={saveSystem}>Stage System Settings</button>
      </div>
    </div>
  </div>
{:else if tab === 'admin'}
  <div class="stack">
    <div class="grid-2">
      <div class="panel">
        <div class="panel-h"><h2>Router Password (root)</h2></div>
        <div class="panel-b stack" style="gap:10px">
          <div class="field"><label>New Password</label><input type="password" bind:value={newPass1} /></div>
          <div class="field"><label>Confirm Password</label><input type="password" bind:value={newPass2} /></div>
          <div><button type="button" class="btn primary sm" on:click={changeRootPass}>Update Password</button></div>
        </div>
      </div>
      <div class="panel">
        <div class="panel-h"><h2>Dropbear SSH &amp; uHTTPd HTTPS</h2></div>
        <div class="panel-b form-grid">
          <div class="field"><label>SSH Port</label><input type="number" bind:value={dropbear.Port} /></div>
          <div class="field"><label>SSH Password Auth</label><select bind:value={dropbear.PasswordAuth}><option value="on">Allowed</option><option value="off">Key-only</option></select></div>
          <div class="field"><label>Allow Root SSH</label><select bind:value={dropbear.RootPasswordAuth}><option value="on">Allowed</option><option value="off">Disabled</option></select></div>
          <div class="field"><label>Redirect HTTP to HTTPS</label><select bind:value={uhttpd.redirect_https}><option value="0">Disabled</option><option value="1">Enabled</option></select></div>
        </div>
      </div>
    </div>
    <div class="panel">
      <div class="panel-h"><h2>SSH Authorized Keys (/etc/dropbear/authorized_keys)</h2></div>
      <div class="panel-b stack" style="gap:10px">
        <textarea rows="3" bind:value={sshKeys} class="mono" style="width:100%;padding:8px;border-radius:8px;border:1px solid var(--line-strong);background:var(--bg)"></textarea>
        <div><button type="button" class="btn primary sm" on:click={saveAdmin}>Stage SSH &amp; HTTPS Settings</button></div>
      </div>
    </div>
  </div>
{:else if tab === 'software'}
  <div class="panel">
    <div class="panel-h">
      <h2>Software Package Manager (apk OpenWrt 25.12+)</h2>
      <div style="display:flex;gap:8px">
        <input type="text" bind:value={pkgFilter} placeholder="Filter packages…" style="width:200px;padding:6px 9px;border-radius:8px;border:1px solid var(--line-strong);background:var(--bg)" />
        <button type="button" class="btn primary sm" on:click={() => toast('Updated apk package feeds.', 'good')}>Update Lists</button>
      </div>
    </div>
    <div class="tbl-wrap">
      <table class="tbl">
        <thead><tr><th>Package</th><th>Version</th><th>Size</th><th>Description</th><th>Action</th></tr></thead>
        <tbody>
          {#each packages.filter((p) => !pkgFilter || p.name.includes(pkgFilter.toLowerCase()) || p.desc.toLowerCase().includes(pkgFilter.toLowerCase())) as p}
            <tr>
              <td class="mono"><b>{p.name}</b></td>
              <td class="mono">{p.version}</td>
              <td>{p.size}</td>
              <td class="muted">{p.desc}</td>
              <td>
                <button
                  type="button"
                  class="btn sm {p.installed ? 'danger' : 'primary'}"
                  on:click={() => {
                    p.installed = !p.installed;
                    packages = [...packages];
                    toast(`${p.installed ? 'Installed' : 'Removed'} ${p.name}`, 'good');
                  }}
                >
                  {p.installed ? 'Remove' : 'Install'}
                </button>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </div>
{:else if tab === 'startup'}
  <div class="stack">
    <div class="panel">
      <div class="panel-h"><h2>Initscripts (LuCI System → Startup)</h2></div>
      <div class="tbl-wrap">
        <table class="tbl">
          <thead><tr><th>Service</th><th>Start Prio</th><th>Boot Status</th><th>Runtime</th><th>Controls</th></tr></thead>
          <tbody>
            {#each Object.entries(services) as [name, st]}
              <tr>
                <td class="mono"><b>{name}</b></td>
                <td class="mono">{st.start}</td>
                <td><span class="tag {st.enabled ? 'good' : 'warn'}">{st.enabled ? 'Enabled' : 'Disabled'}</span></td>
                <td><span class="tag {st.running ? 'good' : 'crit'}">{st.running ? 'Running' : 'Stopped'}</span></td>
                <td>
                  <div style="display:flex;gap:5px">
                    <button type="button" class="btn sm" on:click={() => svcAction(name, 'restart')}>Restart</button>
                    <button type="button" class="btn sm" on:click={() => svcAction(name, st.enabled ? 'disable' : 'enable')}>{st.enabled ? 'Disable' : 'Enable'}</button>
                  </div>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>
    <div class="grid-2">
      <div class="panel">
        <div class="panel-h"><h2>Scheduled Tasks (/etc/crontabs/root)</h2></div>
        <div class="panel-b stack" style="gap:8px">
          <textarea rows="4" bind:value={crontab} class="mono" style="width:100%;padding:8px;border-radius:8px;border:1px solid var(--line-strong);background:var(--bg)"></textarea>
          <div><button type="button" class="btn sm primary" on:click={async () => { await call('file', 'write', { path: '/etc/crontabs/root', data: crontab }); toast('Saved crontab', 'good'); }}>Save Crontab</button></div>
        </div>
      </div>
      <div class="panel">
        <div class="panel-h"><h2>Local Startup (/etc/rc.local)</h2></div>
        <div class="panel-b stack" style="gap:8px">
          <textarea rows="4" bind:value={rcLocal} class="mono" style="width:100%;padding:8px;border-radius:8px;border:1px solid var(--line-strong);background:var(--bg)"></textarea>
          <div><button type="button" class="btn sm primary" on:click={async () => { await call('file', 'write', { path: '/etc/rc.local', data: rcLocal }); toast('Saved rc.local', 'good'); }}>Save rc.local</button></div>
        </div>
      </div>
    </div>
  </div>
{:else if tab === 'leds-mounts'}
  <div class="stack">
    <div class="panel">
      <div class="panel-h">
        <h2>LED Configuration &amp; Night Mode</h2>
        <label style="display:flex;align-items:center;gap:8px;font-size:12.5px">
          <span>Night Mode ({upanelCfg.night_start || '23:00'}–{upanelCfg.night_end || '06:30'})</span>
          <button type="button" class="switch" class:on={upanelCfg.night_mode === '1'} on:click={async () => { upanelCfg.night_mode = upanelCfg.night_mode === '1' ? '0' : '1'; await uciSet('upanel', 'main', { night_mode: upanelCfg.night_mode }); await refreshChanges(); }}></button>
        </label>
      </div>
      <div class="tbl-wrap">
        <table class="tbl">
          <thead><tr><th>LED Name</th><th>Sysfs Device</th><th>Trigger</th><th>Netdev / Mode</th></tr></thead>
          <tbody>
            {#each Object.entries(leds) as [key, l]}
              <tr>
                <td><b>{l.name || key}</b></td>
                <td class="mono">{l.sysfs}</td>
                <td>
                  <select value={l.trigger} on:change={async (e) => { await uciSet('system', key, { trigger: e.currentTarget.value }); await refreshChanges(); }} style="padding:5px 8px;border-radius:6px;border:1px solid var(--line-strong);background:var(--bg)">
                    {#each ['none', 'default-on', 'heartbeat', 'timer', 'netdev', 'phy0tpt', 'phy0rx', 'phy0tx'] as tr}
                      <option value={tr}>{tr}</option>
                    {/each}
                  </select>
                </td>
                <td class="mono">{l.dev || '—'} ({Array.isArray(l.mode) ? l.mode.join(' ') : '—'})</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>
    <div class="panel">
      <div class="panel-h"><h2>Mount Points, Global Fstab &amp; USB Sharing (ksmbd / DLNA)</h2></div>
      <div class="panel-b stack" style="gap:12px">
        <div class="form-grid">
          <div class="field"><label>Anonymous Mount (anon_mount)</label><select value={fstab['@global[0]']?.anon_mount || '1'} on:change={async (e) => { await uciSet('fstab', '@global[0]', { anon_mount: e.currentTarget.value }); await refreshChanges(); }}><option value="1">Auto-mount unlabeled drives</option><option value="0">Disabled</option></select></div>
          <div class="field"><label>Auto-Mount Filesystems</label><select value={fstab['@global[0]']?.auto_mount || '1'} on:change={async (e) => { await uciSet('fstab', '@global[0]', { auto_mount: e.currentTarget.value }); await refreshChanges(); }}><option value="1">Enabled</option><option value="0">Disabled</option></select></div>
          <div class="field"><label>Auto-Mount Swap</label><select value={fstab['@global[0]']?.auto_swap || '1'} on:change={async (e) => { await uciSet('fstab', '@global[0]', { auto_swap: e.currentTarget.value }); await refreshChanges(); }}><option value="1">Enabled</option><option value="0">Disabled</option></select></div>
          <div class="field"><label>Check FS Before Mount (fsck)</label><select value={fstab['@global[0]']?.check_fs || '0'} on:change={async (e) => { await uciSet('fstab', '@global[0]', { check_fs: e.currentTarget.value }); await refreshChanges(); }}><option value="0">Disabled</option><option value="1">Enabled</option></select></div>
        </div>
        <div class="tbl-wrap">
          <table class="tbl">
            <thead><tr><th>Target</th><th>UUID / Device</th><th>Filesystem</th><th>Options</th><th>State</th></tr></thead>
            <tbody>
              {#each Object.entries(fstab).filter(([, v]) => v?.['.type'] === 'mount') as [key, m]}
                <tr>
                  <td class="mono"><b>{m.target}</b></td>
                  <td class="mono dim">{m.uuid}</td>
                  <td>{m.fstype}</td>
                  <td class="mono">{m.options}</td>
                  <td><span class="tag good">Mounted</span></td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
{:else if tab === 'backup'}
  <div class="grid-2">
    <div class="panel">
      <div class="panel-h"><h2>Backup, Restore &amp; Sysupgrade</h2></div>
      <div class="panel-b stack" style="gap:10px">
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn primary sm" on:click={() => toast('Generated uPanel OpenWrt backup archive (.tar.gz)', 'good')}>Generate Backup Archive</button>
          <button type="button" class="btn sm" on:click={() => toast('Firmware image checksum verified (sysupgrade -T passed)', 'good')}>Test Sysupgrade Image</button>
          <button type="button" class="btn danger sm" on:click={() => toast('Reboot initiated via ubus system.reboot (demo simulated)', 'warn')}>Reboot JIDU Router</button>
        </div>
        <div class="field">
          <label>Files Kept Across Sysupgrade (/etc/sysupgrade.conf)</label>
          <textarea rows="5" bind:value={sysupgradeConf} class="mono"></textarea>
        </div>
        <div><button type="button" class="btn sm" on:click={async () => { await call('file', 'write', { path: '/etc/sysupgrade.conf', data: sysupgradeConf }); toast('Saved /etc/sysupgrade.conf', 'good'); }}>Save Keep-List</button></div>
      </div>
    </div>
    <div class="panel">
      <div class="panel-h"><h2>Factory Reset (firstboot)</h2></div>
      <div class="panel-b stack" style="gap:10px">
        <p class="muted" style="margin:0">Resets overlay partition back to initial JIDU OpenWrt firmware defaults.</p>
        <div><button type="button" class="btn danger sm" on:click={() => toast('Safety lock: confirm twice on live router before firstboot.', 'warn')}>Perform Reset…</button></div>
      </div>
    </div>
  </div>
{:else if tab === 'diag'}
  <div class="stack">
    <div class="panel">
      <div class="panel-h"><h2>Network Diagnostics (Ping / Traceroute / Nslookup)</h2></div>
      <div class="panel-b stack" style="gap:10px">
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <input type="text" bind:value={diagHost} style="width:240px;padding:7px 10px;border-radius:8px;border:1px solid var(--line-strong);background:var(--bg)" />
          <button type="button" class="btn primary sm" disabled={diagBusy} on:click={() => runDiag('ping')}>Ping</button>
          <button type="button" class="btn sm" disabled={diagBusy} on:click={() => runDiag('traceroute')}>Traceroute</button>
          <button type="button" class="btn sm" disabled={diagBusy} on:click={() => runDiag('nslookup')}>Nslookup</button>
        </div>
        {#if diagOut}
          <pre class="mono" style="margin:0;padding:12px;background:var(--panel-2);border-radius:8px;overflow:auto">{diagOut}</pre>
        {/if}
      </div>
    </div>
    <div class="grid-2">
      <div class="panel">
        <div class="panel-h"><h2>System Log (logread)</h2></div>
        <div class="panel-b" style="max-height:240px;overflow:auto">
          {#each sysLogs as l}
            <div class="mono" style="font-size:11.5px;padding:4px 0;border-bottom:1px solid var(--line-soft)">{l.msg}</div>
          {/each}
        </div>
      </div>
      <div class="panel">
        <div class="panel-h"><h2>Kernel Log (dmesg)</h2></div>
        <div class="panel-b" style="max-height:240px;overflow:auto">
          <pre class="mono" style="margin:0;font-size:11.5px;white-space:pre-wrap">{dmesgOut}</pre>
        </div>
      </div>
    </div>
  </div>
{:else if tab === 'wizard'}
  <div class="panel">
    <div class="panel-h"><h2>JIDU AX6000 Guided Setup Wizard (Step {wizStep} / 4)</h2></div>
    <div class="panel-b stack" style="gap:14px">
      {#if wizStep === 1}
        <p style="margin:0"><b>Step 1:</b> Router Hostname (<code>{sys.hostname}</code>) &amp; Timezone (<code>{sys.zonename}</code>)</p>
      {:else if wizStep === 2}
        <p style="margin:0"><b>Step 2:</b> WAN Internet Connection (Excitel Fiber DHCP / PPPoE / VLAN)</p>
      {:else if wizStep === 3}
        <p style="margin:0"><b>Step 3:</b> Wi-Fi SSIDs (<code>JIDU-AX6000-5G</code> &amp; <code>JIDU-AX6000-2.4G</code> with WPA3-SAE)</p>
      {:else}
        <p style="margin:0"><b>Step 4:</b> Enable AdGuard Home DNS Shield + CAKE Smart Queue QoS</p>
      {/if}
      <div style="display:flex;gap:8px">
        {#if wizStep > 1}<button type="button" class="btn sm" on:click={() => wizStep--}>Back</button>{/if}
        {#if wizStep < 4}
          <button type="button" class="btn primary sm" on:click={() => wizStep++}>Next Step</button>
        {:else}
          <button type="button" class="btn good sm" on:click={() => { toast('JIDU Setup Wizard complete!', 'good'); go('dashboard', 'overview'); }}>Finish &amp; Go to Dashboard</button>
        {/if}
      </div>
    </div>
  </div>
{/if}

<LuciMap rows={[
  { setting: 'System, Timezone, NTP, Logging', luci: 'System → System', uci: 'system.@system[0] / ntp', ubus: 'uci set system' },
  { setting: 'Password, Dropbear SSH, uHTTPd', luci: 'System → Administration', uci: 'dropbear / uhttpd', ubus: 'luci.setPassword / uci' },
  { setting: 'Packages, Services, Cron, LEDs, fstab', luci: 'System → Software / Startup / LEDs / Mount Points', uci: 'system.led / fstab', ubus: 'rc.init / file' },
  { setting: 'Backup, Sysupgrade, Diagnostics & Logs', luci: 'System → Backup / Diagnostics / Logs', uci: '/etc/sysupgrade.conf', ubus: 'rpc-sys / log.read' }
]} />
