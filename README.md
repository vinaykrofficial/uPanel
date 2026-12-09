<div align="center">

<img src="docs/banner.svg" alt="uPanel — JIDU Edition" width="900">

<br/>

[![Live Demo](https://img.shields.io/badge/▶_Live_Interactive_Demo-vinaykrofficial.github.io%2FuPanel%2Fdemo-006FFF?style=for-the-badge)](https://vinaykrofficial.github.io/uPanel/demo/)
[![Website](https://img.shields.io/badge/Overview_Page-vinaykrofficial.github.io%2FuPanel-3b82f6?style=for-the-badge)](https://vinaykrofficial.github.io/uPanel/)
[![Latest Release](https://img.shields.io/github/v/release/vinaykrofficial/uPanel?style=for-the-badge&color=1da754&label=Release)](https://github.com/vinaykrofficial/uPanel/releases/latest)
![OpenWrt](https://img.shields.io/badge/OpenWrt-25.12%2B_apk_%7C_opkg-38bdf8?style=for-the-badge)
![Target](https://img.shields.io/badge/JIDU_AX6000-IPQ9554_%7C_Filogic_830-7b61ff?style=for-the-badge)

**Zero-bloat, offline-first router command center engineered for JIDU AX6000 / JioRouter OpenWrt builds.**  
*Brings Ubiquiti UniFi visual clarity, Lookout JIDU telemetry, and full LuCI UCI parity together — without touching `/cgi-bin/luci`.*

[Try Live Demo](https://vinaykrofficial.github.io/uPanel/demo/) · [Overview Site](https://vinaykrofficial.github.io/uPanel/) · [Quick Install](#quick-install-on-jidu--openwrt-routers) · [Download `.apk`](https://github.com/vinaykrofficial/uPanel/releases/latest) · [Feature Matrix](#8-hub-luci-parity-matrix)

</div>

---

<div align="center">
  <a href="https://vinaykrofficial.github.io/uPanel/">
    <img src="docs/preview-dark.png" alt="uPanel Dashboard Preview (Dark Mode)" width="880">
  </a>
  <br/>
  <sub><b>uPanel Dashboard (`#/dashboard/overview`)</b> — 6 quick-action cards, live DSA RJ45 port rack, gradient throughput chart, AdGuard Home shield &amp; signal bars.</sub>
</div>

---

## Why uPanel?

Standard OpenWrt LuCI exposes hundreds of raw options across scattered menus, while minimalist dashboards leave out advanced routing, VLANs, and firewall rules. **uPanel** bridges both worlds in a **~103 KB** static SPA talking directly to OpenWrt `ubus` / `rpcd` / `UCI`:

| Pillar | What uPanel Delivers |
| :--- | :--- |
| **UniFi-Inspired Clarity** | Frosted-glass responsive shell, Light / Dark / System themes, GPU-gliding tabs, interactive curved SVG network topology, physical RJ45 switch jack rack with live LEDs, and a `Ctrl/⌘ + K` Quick Jump palette. |
| **Lookout JIDU Telemetry** | Tailored for **JIDU AX6000** (`192.168.2.1` ONT-safe subnet, `2.5GbE` DSA ports, `ath11k` / `mt76`), live WAN ISP & latency tracking, 30-day uptime & outage insights, **Where Data Goes** GeoIP/ASN map, 10-sample median Room Coverage tester, Client Path Trace, `.pcap` capture, Privacy IP/MAC blur mode, and full **AdGuard Home** controls. |
| **Complete LuCI Parity & Safety** | Every setting LuCI exposes — staged via `uci`, inspected in a live before/after Diff modal, and applied with a **90-second anti-lockout auto-rollback** (`uci apply` + `uci confirm`). Every screen carries collapsible **Where to verify in OpenWrt LuCI & UCI** breadcrumbs. |

---

## Quick Install on JIDU / OpenWrt Routers

> [!NOTE]
> **Non-destructive coexistence:** uPanel installs to `/www/upanel/` with least-privilege `rpcd` ACLs. LuCI remains untouched at `/cgi-bin/luci`.

### 1. One-Line SSH Install *(Recommended — OpenWrt 25.12+ `apk` & 22.03–24.10 `opkg`)*

SSH into your router (`ssh root@192.168.2.1`) and run:

```sh
curl -fsSL https://raw.githubusercontent.com/vinaykrofficial/uPanel/main/install.sh | sh
```

*(Using BusyBox `wget` / GitHub Pages mirror:)*

```sh
wget -qO- https://vinaykrofficial.github.io/uPanel/install.sh | sh
```

<details>
<summary><b>Installer options, offline <code>.apk</code> install &amp; clean uninstall</b></summary>

- **Installer flags:**
  - `--full` *(default)* — installs `upanel` + `rpcd-mod-iwinfo`, `rpcd-mod-rpcsys`, `etherwake`, `px5g`, and HTTPS support.
  - `--core` — installs minimal HTTP-only `upanel` core package.
  - `--tarball` — forces extraction from `upanel-*-openwrt.tar.gz` instead of `.apk` packages.

- **Offline `.apk` install (OpenWrt 25.12+ / Snapshot, `PKGARCH:=all`):**
  Download `upanel-*.apk` and `upanel-full-*.apk` from [Releases](https://github.com/vinaykrofficial/uPanel/releases/latest):
  ```sh
  apk add --allow-untrusted ./upanel-*.apk ./upanel-full-*.apk
  ```

- **Clean uninstall:**
  ```sh
  /usr/share/upanel/uninstall.sh
  ```

</details>

---

## 8-Hub LuCI Parity Matrix

Every feature is organized under 8 top-level categories with segmented tabs at the top of each hub:

| Category | Included Tabs & OpenWrt Capabilities |
| :--- | :--- |
| **Dashboard** | `UniFi Overview` (6 action cards, RJ45 port rack, live chart, AdGuard toggle) · `30-Day Insights` · `Where Data Goes` (GeoIP/ASN) · `LuCI System Status` (`system.board`, memory, `/overlay`, leases) |
| **Topology & Ports** | `Network Map` (expandable ISP → Gateway → 5 GHz / 2.4 GHz / Wired SVG tree + side inspector) · `DSA Ports & Switch` (`wan`, `lan1–4`, `2.5GbE` counters) |
| **Clients & Flows** | `Client Devices` (filterable directory + Inspector Drawer: Path Trace, apps/domains, WoL, Wi-Fi kick, `fw4` block, `.pcap` capture) · `Live Connections` (`nf_conntrack`) |
| **Wi-Fi & Radios** | `Wi-Fi SSIDs` (`wifi-iface`, WPA3-SAE/OWE/RADIUS, `802.11r/k/v/w`, MAC filters, WMM/DTIM) · `Radio Hardware` (`HE160`, country, TX power, RTS/frag) · `Guest & IoT` · `Channel Scanner` · `Room Coverage` · `AP / Repeater / Mesh` |
| **Network & Routing** | `Interfaces` (`dhcp`, `static`, `pppoe`, `wireguard`, `6in4`, MTU, metric) · `Devices & VLANs` (bridges, STP, IGMP, DSA `bridge-vlan`) · `DHCP & DNS` (`dnsmasq`, DNSSEC, TFTP/PXE, static leases, `A`/`CNAME`) · `Network Segments` · `WAN & Multi-WAN` (`mwan3`) · `Routing & ARP` · `DDNS & IPv6` |
| **Firewall & AdGuard** | `Zones & General` (`fw4` policies, SYN-flood, HW/SW flow offloading) · `Port Forwards` (DNAT + hairpin) · `Traffic & NAT Rules` · `DMZ & UPnP` · `AdGuard & Adblock` (DoH presets, allowlists) · `Parental Controls` |
| **Traffic, QoS & VPN** | `Live Monitor` · `Usage History` (`vnstat2`/`nlbwmon`) · `Smart Queue (SQM)` (CAKE / `fq_codel`, overhead, ECN) · `WireGuard & OpenVPN` · `Tailscale` |
| **System & Admin** | `System & Clock` (hostname, TZ, syslog, NTP) · `Administration & SSH` (root password, Dropbear, SSH keys, uHTTPd) · `Software (apk/opkg)` · `Startup & Cron` (`rc.list`, `crontab`, `rc.local`) · `LEDs & Mount Points` (`fstab`, Night Mode) · `Backup & Firmware` (`sysupgrade.conf`, `firstboot`) · `Diagnostics & Logs` · `Setup Wizard` |

---

## JIDU Router Hardware Support

Tested & tailored around the OpenWrt target specs used across the JIDU ecosystem:

| Target Family | SoC & Wi-Fi | Highlights |
| :--- | :--- | :--- |
| **Jidu / JioRouter AX6000** (`6111`, `6411`, `6611`, `6811`, `6911`) | Qualcomm IPQ9554 · `ath11k` | 4x4 HE160 5 GHz + 2.4 GHz, `2.5GbE` + `1GbE` DSA ports, hardware flow offloading, thermal telemetry |
| **Jidu AX6000 MediaTek** (`JIDU6101`, `JIDU6J01` / `6801`) | MediaTek Filogic 830 (`MT7986A`) · `mt76` | Full dynamic `iwinfo` / `nl80211` discovery, `apk` (25.12+) & `opkg` compatibility |
| **Any OpenWrt 22.03 – 25.12+ Router** | `PKGARCH:=all` | Runtime ubus capability probing adapts cleanly to any OpenWrt board |

---

## Development, Builds & Branch Model

<details>
<summary><b>Local dev server, tests, and Git branch workflow</b></summary>

```sh
npm install
npm run dev                      # Live mock JIDU AX6000 UI at http://localhost:5173
ROUTER=192.168.2.1 npm run dev   # Proxy /ubus directly to a live JIDU router
npm run check                    # Svelte 5 + TypeScript strict check
npm test                         # Contract, ACL & LuCI parity tests
npm run build                    # Production OpenWrt SPA -> dist/
npm run build:demo               # Static interactive mock demo -> dist-demo/
```

- **`main`** *(default branch)*: Stable tagged releases (`v1.0.1`) & GitHub Pages demo deployments.
- **`development`**: Active integration branch for making and testing changes prior to merging into `main`.

</details>

---

## Acknowledgements & License

- **Design & Telemetry Inspiration:** Ubiquiti UniFi Network interface · [vinaykrofficial/lookout-jidu-ax6000](https://github.com/vinaykrofficial/lookout-jidu-ax6000) · [ipankajkumar93/flux](https://github.com/ipankajkumar93/flux)
- **Maintained by:** [@vinaykrofficial](https://github.com/vinaykrofficial) · Licensed under **GPL-3.0-or-later**
