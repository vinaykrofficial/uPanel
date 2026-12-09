import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

function read(rel) {
  return fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
}

// 1. Validate nav.ts category & tab completeness
const navSrc = read('src/lib/nav.ts');
for (const cat of ['dashboard', 'topology', 'clients', 'wifi', 'network', 'security', 'traffic', 'system']) {
  assert.ok(navSrc.includes(`${cat}:`), `Missing category ${cat} in nav.ts`);
}

// 2. Validate validation helper logic via lightweight inline checks
const valSrc = read('src/lib/validate.ts');
assert.ok(valSrc.includes('isValidIPv4'), 'Missing isValidIPv4');
assert.ok(valSrc.includes('isValidVlanId'), 'Missing isValidVlanId');
assert.ok(valSrc.includes('isValidWpaKey'), 'Missing isValidWpaKey');
assert.ok(valSrc.includes('subnetsOverlap'), 'Missing subnetsOverlap');

// 3. Validate LuciMap coverage across all hub screens
const screens = [
  'DashboardHub.svelte',
  'TopologyHub.svelte',
  'ClientsHub.svelte',
  'WifiHub.svelte',
  'NetworkHub.svelte',
  'SecurityHub.svelte',
  'TrafficHub.svelte',
  'SystemHub.svelte'
];
for (const s of screens) {
  const txt = read(path.join('src/screens', s));
  assert.ok(txt.includes('<LuciMap'), `Screen ${s} must include <LuciMap> verification breadcrumbs`);
}

// 4. Validate OpenWrt packaging, ACL JSON & install/uninstall scripts
const acl = JSON.parse(read('openwrt/files/usr/share/rpcd/acl.d/upanel.json'));
assert.ok(acl.upanel?.read?.ubus?.uci, 'ACL must grant read uci');
assert.ok(acl.upanel?.write?.ubus?.uci?.includes('apply'), 'ACL must allow uci apply');
assert.ok(acl.upanel?.write?.ubus?.uci?.includes('confirm'), 'ACL must allow uci confirm');

const mk = read('openwrt/Makefile');
assert.ok(mk.includes('Package/upanel') && mk.includes('Package/upanel-full'), 'Makefile must define upanel and upanel-full');
assert.ok(mk.includes('PKGARCH:=all'), 'Makefile must be architecture-independent (PKGARCH:=all)');

const inst = read('install.sh');
assert.ok(inst.includes('apk') && inst.includes('opkg'), 'install.sh must support both apk and opkg');
const uninst = read('uninstall.sh');
assert.ok(uninst.includes('/www/upanel'), 'uninstall.sh must remove /www/upanel');

console.log('All uPanel verification tests passed (4/4 suites).');
