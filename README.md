<div align="center">

# uPanel for JIDU Routers

### UniFi-inspired OpenWrt Router Control Center · Flux Safety · Lookout JIDU Telemetry · Full LuCI Parity

[![Live Interactive Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-006FFF?style=for-the-badge)](https://vinaykrofficial.github.io/uPanel/)
![OpenWrt](https://img.shields.io/badge/OpenWrt-25.12%2B%20%2F%20Snapshot-1da754?style=for-the-badge)
![Target](https://img.shields.io/badge/JIDU%20AX6000-IPQ9554%20%7C%20Filogic%20830-7b61ff?style=for-the-badge)

</div>

**uPanel** combines:
1. **Ubiquiti UniFi Interface** — Clean split-rail + category-tabbed UI, live LED gateway badge, interactive topology map, signal/link quality badges, and crisp Light & Dark themes.
2. **Flux (`ipankajkumar93/flux`) Engineering** — Standard OpenWrt `ubus` / `rpcd` / `UCI` backend (`POST /ubus`), staged UCI diff review, timed 90-second anti-lockout auto-rollback (`uci apply` + `uci confirm`), `LuciMap` verification breadcrumbs on every screen, `Ctrl/⌘ + K` Quick Jump, and least-privilege `rpcd` ACLs.
3. **Lookout JIDU (`vinaykrofficial/lookout-jidu-ax6000`) Telemetry** — JIDU AX6000 (`192.168.2.1` default, `ath11k` / `mt76`), ISP/ASN auto-detection, 30-day uptime & latency insights, "Where Your Data Goes" geo/ASN breakdown, 10-sample median Room Coverage tester, Path Trace, AdGuard Home shield & DoH presets, Privacy IP/MAC Redact mode, and `.pcap` client packet capture.
4. **Full OpenWrt LuCI Parity** — Organized neatly by category tabs covering Status, Interfaces, Bridges & DSA Bridge-VLANs, Wireless (`802.11r/k/v/w`, SAE/OWE, RADIUS, MAC filters, RF hardware), `dnsmasq` DHCP/DNS/TFTP/Static Leases/CNAMEs, Static Routes & ARP, `fw4` Firewall Zones/Port Forwards/Rules/Flow Offloading, CAKE SQM QoS, WireGuard & Tailscale, Adblock/BanIP/UPnP/DMZ, System/NTP, Dropbear SSH & uHTTPd, `apk`/`opkg` Software, Startup/Cron, LEDs & `fstab` Mounts, Backup/Sysupgrade, and Diagnostics/Logs.

---

## Live Interactive Demo

Try the complete interactive UI right in your browser (all tabs, staged UCI diff & 90s rollback, client inspector, channel scanner, and dark/light themes):

👉 **[https://vinaykrofficial.github.io/uPanel/](https://vinaykrofficial.github.io/uPanel/)**

---

## Install on JIDU / OpenWrt Routers

LuCI stays completely untouched at `/cgi-bin/luci` while **uPanel** runs at `http(s)://<router-ip>/upanel/`.

### One-line install (recommended — supports `apk` on OpenWrt 25.12+ & `opkg` on 22.03–24.10)

```sh
curl -fsSL https://raw.githubusercontent.com/vinaykrofficial/uPanel/main/install.sh | sh
```

*(Or with `wget` / `uclient-fetch`:)*

```sh
wget -qO- https://vinaykrofficial.github.io/uPanel/install.sh | sh
```

Optional flags: `-s -- --core` (HTTP-only minimal install) or `-s -- --tarball` (force direct tarball install).

### Direct `.apk` install (OpenWrt 25.12+ / Snapshot, `PKGARCH:=all`)

Download `upanel-*.apk` and `upanel-full-*.apk` from [**GitHub Releases**](https://github.com/vinaykrofficial/uPanel/releases/latest) and run:

```sh
apk add --allow-untrusted ./upanel-*.apk ./upanel-full-*.apk
```

### Signed `apk` feed install

```sh
mkdir -p /etc/apk/keys /etc/apk/repositories.d
wget -O /etc/apk/keys/upanel.pem https://vinaykrofficial.github.io/uPanel/keys/upanel.pem
echo 'https://vinaykrofficial.github.io/uPanel/apk/packages.adb' > /etc/apk/repositories.d/upanel.list
apk update && apk add upanel-full
```

### Uninstall

```sh
/usr/share/upanel/uninstall.sh
```

---

## Local Development & Mock Preview

```sh
npm install
npm run dev                       # Interactive mock JIDU AX6000 UI at http://localhost:5173
ROUTER=192.168.2.1 npm run dev    # Proxy /ubus to a live JIDU OpenWrt router
npm run check                     # Svelte + TypeScript verification
npm test                          # Unit & LuCI parity contract checks
npm run build                     # Production router SPA bundle -> dist/
npm run build:demo                # Static GitHub Pages demo -> dist-demo/
```

## Branches

- **`main`** *(default branch)*: Stable tagged releases & GitHub Pages live demo deployments.
- **`development`**: Active development branch for making and testing new changes before releasing to `main`.
