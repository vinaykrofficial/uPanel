# Changelog

## [1.0.4] — 2026-12-25

### Added & Hardened (Upstream Sync from `ipankajkumar93/flux`)
- **Anti-Lockout Rollback Safety (`confirm.ts`, `ConfirmApply.svelte`, `ubus.ts`):**
  - Wall-clock deadline countdown prevents background browser tabs from drifting out of sync with the router.
  - Router `uci apply` timer now runs **20s longer** than the UI countdown so the browser always decides Keep vs. Revert first.
  - Pending-rollback guard persists across tab reloads (`sessionStorage`) and blocks plain `uciCommit()` or a second `applyWithRollback()` while a window is open (preventing `rpcd` from wiping the rollback snapshot).
  - Handles `UBUS_STATUS_NOT_FOUND` (4) and `UBUS_STATUS_NO_DATA` (5) on `uci confirm`/`uci rollback` as "already rolled back", locks countdown while confirmation is in flight, and reports clear guidance on apply timeouts.
  - Adds `aria-modal="true"` and raised stacking order (`z-index: 1200`) to the Keep/Rollback dialog.
- **Session & ubus Reliability (`ubus.ts`, `unsaved.ts`, `ChangesBar.svelte`):**
  - Single-flight `probeSessionAlive()` check prevents a burst of concurrent `PERMISSION_DENIED` replies from racing to log out the user.
  - Detects unexpected `text/html` responses (captive portal or proxy intercepting `/ubus`) with a clear error message.
  - `uciDelete` treats `UBUS_STATUS_NOT_FOUND` (4) on an already-absent option as success (OpenWrt 25.12.6 fix).
  - `unsaved.ts` exposes `changesError` so a failed `uci changes` call is shown with a **Retry** button instead of silently pretending nothing is pending; `revertAllChanges(onlyConfigs?)` supports scoped revert.
- **Least-Privilege `rpcd` ACL (`openwrt/files/usr/share/rpcd/acl.d/upanel.json`):**
  - Replaced `"uci": ["*"]` wildcard with an explicit list of UCI configs (excluding `rpcd` login hashes and `luci`).
  - Documented that write access to cron and `authorized_keys` makes the `upanel` admin group root-equivalent.
  - Added a `upanel-readonly` ACL group for read-only dashboards, topology, telemetry, and logs.
- **Release Workflow (`.github/workflows/release.yml`):**
  - Added explicit `name: ${{ github.ref_name }}` release title for GitHub Releases compatibility.

### Fixed
- **Top Apps Across Network (`telemetry.ts`, `DashboardHub.svelte`, `ClientsHub.svelte`, `upanel.json`):** Added multi-source domain/flow inference across AdGuard Home `querylog.json`, `dnsmasq` logs, and `/proc/net/nf_conntrack` using longest-suffix app mapping.

## [1.0.3] — 2026-12-09

### Fixed & Changed
- **Real 1-Second WAN & Interface Throughput Telemetry (`telemetry.ts`):** Replaced dummy/sine-wave WAN figures with real OpenWrt `ubus` delta-byte counter measurements (`network.interface.dump` active WAN discovery + 1s `network.device.status` & `/sys/class/net/*` statistics deltas, `luci.getRealtimeStats` initial seeding, and gateway RTT ping probes) across the top bar, Dashboard Overview, Topology, and Live Monitor.
- **Lookout JIDU Tree Topology Layout (`TopologyHub.svelte`):** Ported the 4-tier Lookout JIDU network tree with fixed-size rounded cards, vendor/device glyphs, `(you)` focus ring, adaptive column layout, and speed-scaled animated traffic dots.

## [1.0.2] — 2026-12-09

### Added
- **Modern UniFi OS Login Page (`Login.svelte`):** Redesigned sign-in screen with frosted-glass card, glowing UniFi-inspired ring emblem, ambient mesh/signal-ring backdrop, JIDU AX6000 console pill, Classic LuCI link, Dark/Light theme switcher, show/hide password eye toggle, quick demo key fill, and capability strip.
- **Top-Bar Logout & Demo Session Persistence:** Always-visible `Logout` button in the Shell top bar (`Shell.svelte`) paired with `sessionStorage` sign-out/re-login persistence in Interactive Demo mode (`ubus.ts`).

## [1.0.1] — 2026-12-09

### Added
- **Direct One-Line Installer (`install.sh`) & Uninstaller (`uninstall.sh`):** Auto-detects `apk` (OpenWrt 25.12+/Snapshot) and `opkg` (22.03–24.10), installs signed `.apk` packages or falls back seamlessly to the release tarball, ensures `uhttpd.main.ubus_prefix='/ubus'`, and leaves LuCI untouched.
- **OpenWrt 25.12+ `.apk` Packages (`upanel` & `upanel-full`, `PKGARCH:=all`):** Automated OpenWrt 25.12.6 SDK build workflow (`.github/workflows/release.yml`) publishing signed `.apk` packages, `packages.adb` feed, `upanel.pem` public key, and tarball to GitHub Releases and GitHub Pages.

## [1.0.0] — 2026-12-09

First stable release of **uPanel for JIDU Routers** (`Jidu AX6000 Model 6411` / Qualcomm IPQ9554 & MediaTek Filogic 830 on OpenWrt 25.12+).

### Added
- **UniFi + Flux + Lookout JIDU Interface:**
  - Frosted-glass responsive shell with Light, Dark, and System themes, GPU-gliding sidebar & pill tab indicators, `Ctrl/⌘ + K` Quick Jump command palette, and Privacy IP/MAC Redact mode.
  - **6 Quick-Action Cards** and interactive **Physical DSA RJ45 Switch Port Rack** (`WAN`, `LAN 1–4`, `2.5GbE` tier indicators, link/activity LEDs, and port MAC/client details).
  - **Interactive Curved SVG Network Topology** with expandable `5 GHz`, `2.4 GHz`, and `Wired` hub circles and live side inspector.
- **Full OpenWrt LuCI Parity Organized by Category Tabs:**
  - **Dashboard:** UniFi Overview, 30-Day Insights, Where Your Data Goes (GeoIP/ASN), and LuCI System Status.
  - **Topology & Ports:** Network Map and Physical DSA Switch Ports.
  - **Clients & Flows:** Client Devices with Lookout Inspector Drawer (Path Trace, Apps/Domains, Rename, Wake-on-LAN, Kick Wi-Fi, Block/Pause, `.pcap` capture) and Live Connections (`nf_conntrack`).
  - **Wi-Fi & Radios:** Full `wifi-iface` (WPA3-SAE/OWE/RADIUS/`802.11r/k/v/w`/MAC filter) and `wifi-device` RF hardware controls, Guest & IoT wizards, `iwinfo` Channel Scanner, 10-sample median Room Coverage tester, and AP/Repeater/Mesh modes.
  - **Network & Routing:** Full `network` Interfaces (`dhcp`/`static`/`pppoe`/`wireguard`/`6in4`), Devices/Bridges & DSA `bridge-vlan` filtering, `dnsmasq` DHCP/DNS/TFTP/Static Leases/`A`/`CNAME`, Network Segments, WAN & `mwan3` Multi-WAN, Static Routes + Kernel Routing/ARP tables, and DDNS/IPv6.
  - **Firewall & AdGuard:** `fw4` Defaults & Flow Offloading, Zones matrix, Port Forwards (NAT + hairpin reflection), Traffic Rules, DMZ & UPnP (`miniupnpd`), AdGuard Home toggles & DoH presets, Adblock/BanIP allowlists, and Parental Controls.
  - **Traffic, QoS & VPN:** Live Monitor, Usage History (`vnstat2`/`nlbwmon`), CAKE/fq_codel SQM QoS, WireGuard server & peers, and Tailscale.
  - **System & Admin:** System/Timezone/Syslog/NTP, Administration (root password, Dropbear SSH, authorized keys, uHTTPd HTTPS), Software (`apk`/`opkg`), Startup services (`rc.list`) & `/etc/crontabs/root` & `/etc/rc.local`, LEDs & `fstab` Mount Points, Backup/Sysupgrade/Reset, Diagnostics (`ping`/`traceroute`/`nslookup`/`logread`/`dmesg`), and 4-step Setup Wizard.
- **Flux Safety & OpenWrt Packaging:**
  - Staged UCI change tracking, interactive Diff modal, and 90-second timed auto-rollback (`uci apply` + `uci confirm` + `uci rollback`).
  - Least-privilege `rpcd` ACL (`openwrt/files/usr/share/rpcd/acl.d/upanel.json`), `openwrt/Makefile`, `99-upanel` uci-defaults, and live GitHub Pages demo (`https://vinaykrofficial.github.io/uPanel/`).
