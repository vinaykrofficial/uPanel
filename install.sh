#!/bin/sh
# One-line installer for uPanel on JIDU Routers / OpenWrt (25.12+ apk & 22.03-24.10 opkg).
# Usage on the router:
#   curl -fsSL https://raw.githubusercontent.com/vinaykrofficial/uPanel/main/install.sh | sh
#   wget -qO- https://vinaykrofficial.github.io/uPanel/install.sh | sh
#   wget -qO- https://vinaykrofficial.github.io/uPanel/install.sh | sh -s -- --core
set -eu

REPO="vinaykrofficial/uPanel"
PAGES_URL="https://vinaykrofficial.github.io/uPanel"
PKGS="upanel-full"
MODE="auto"
TMP="/tmp/upanel-install.$$"

for arg in "$@"; do
  case "$arg" in
    --core) PKGS="upanel" ;;
    --full) PKGS="upanel-full" ;;
    --tarball) MODE="tarball" ;;
    -h|--help)
      cat <<EOF
Install uPanel for JIDU Routers on OpenWrt (runs alongside LuCI without modifying it).
Options:
  --full      Install upanel-full (default: core UI + Wi-Fi scan, sysupgrade, WoL, HTTPS)
  --core      Install minimal HTTP-only upanel core package
  --tarball   Install directly from release tarball instead of apk feed
EOF
      exit 0
      ;;
    *) echo "Unknown option: $arg" >&2; exit 2 ;;
  esac
done

[ "$(id -u)" = 0 ] || { echo "ERROR: run as root on the router (e.g. ssh root@192.168.2.1)" >&2; exit 1; }
[ -r /etc/openwrt_release ] || { echo "ERROR: /etc/openwrt_release not found. Run this on an OpenWrt router." >&2; exit 1; }

cleanup() { rm -rf "$TMP"; }
trap cleanup EXIT
mkdir -p "$TMP"

fetch() {
  _url="$1"
  _out="$2"
  if command -v curl >/dev/null 2>&1; then
    curl -fsSL --connect-timeout 15 -o "$_out" "$_url" && [ -s "$_out" ] && return 0
  fi
  if command -v uclient-fetch >/dev/null 2>&1; then
    uclient-fetch -q -T 20 -O "$_out" "$_url" && [ -s "$_out" ] && return 0
  fi
  if command -v wget >/dev/null 2>&1; then
    wget -q -T 20 -O "$_out" "$_url" && [ -s "$_out" ] && return 0
  fi
  return 1
}

install_via_apk_feed() {
  echo "==> Checking uPanel signed apk feed..."
  mkdir -p /etc/apk/keys /etc/apk/repositories.d
  fetch "$PAGES_URL/keys/upanel.pem" "$TMP/upanel.pem" || return 1
  mv "$TMP/upanel.pem" /etc/apk/keys/upanel.pem
  printf '%s\n' "$PAGES_URL/apk/packages.adb" > /etc/apk/repositories.d/upanel.list
  apk update || return 1
  # shellcheck disable=SC2086
  apk add --upgrade $PKGS || return 1
  return 0
}

install_via_apk_release() {
  echo "==> Fetching latest .apk packages from GitHub Releases..."
  API_URL="https://api.github.com/repos/$REPO/releases/latest"
  fetch "$API_URL" "$TMP/rel.json" || return 1
  CORE_URL=$(grep -oE 'https://[^"]+upanel-[0-9][^"]*\.apk' "$TMP/rel.json" | grep -v 'upanel-full' | head -n1 || true)
  FULL_URL=$(grep -oE 'https://[^"]+upanel-full-[^"]*\.apk' "$TMP/rel.json" | head -n1 || true)
  [ -n "$CORE_URL" ] || return 1

  fetch "$CORE_URL" "$TMP/upanel.apk" || return 1
  if [ "$PKGS" = "upanel-full" ] && [ -n "$FULL_URL" ]; then
    fetch "$FULL_URL" "$TMP/upanel-full.apk" || return 1
    apk add --allow-untrusted "$TMP/upanel.apk" "$TMP/upanel-full.apk" || return 1
  else
    apk add --allow-untrusted "$TMP/upanel.apk" || return 1
  fi
  return 0
}

install_via_tarball() {
  echo "==> Installing uPanel via release tarball..."
  API_URL="https://api.github.com/repos/$REPO/releases/latest"
  TAR_URL=""
  if fetch "$API_URL" "$TMP/rel.json"; then
    TAR_URL=$(grep -oE 'https://[^"]+upanel-[^"]*-openwrt\.tar\.gz' "$TMP/rel.json" | head -n1 || true)
  fi
  [ -n "$TAR_URL" ] || { echo "ERROR: Could not locate release tarball on GitHub Releases." >&2; return 1; }

  fetch "$TAR_URL" "$TMP/upanel.tar.gz" || { echo "ERROR: Failed to download $TAR_URL" >&2; return 1; }

  DEPS="uhttpd uhttpd-mod-ubus rpcd rpcd-mod-file rpcd-mod-luci luci-lib-jsonc"
  if [ "$PKGS" = "upanel-full" ]; then
    DEPS="$DEPS rpcd-mod-iwinfo rpcd-mod-rpcsys etherwake"
  fi
  if command -v apk >/dev/null 2>&1; then
    apk update >/dev/null 2>&1 || true
    for p in $DEPS; do apk add "$p" >/dev/null 2>&1 || true; done
  elif command -v opkg >/dev/null 2>&1; then
    opkg update >/dev/null 2>&1 || true
    for p in $DEPS; do opkg install "$p" >/dev/null 2>&1 || true; done
  fi

  tar -xzf "$TMP/upanel.tar.gz" -C /
  [ -x /etc/uci-defaults/99-upanel ] && sh /etc/uci-defaults/99-upanel || true
  return 0
}

INSTALLED=0
if [ "$MODE" = "auto" ] && command -v apk >/dev/null 2>&1; then
  if install_via_apk_feed; then
    INSTALLED=1
  elif install_via_apk_release; then
    INSTALLED=1
  fi
fi

if [ "$INSTALLED" = "0" ]; then
  install_via_tarball
fi

LAN_IP=$(uci -q get network.lan.ipaddr 2>/dev/null | cut -d/ -f1 || true)
[ -n "$LAN_IP" ] || LAN_IP="192.168.2.1"
SCHEME="http"
[ "$(uci -q get uhttpd.main.redirect_https 2>/dev/null || true)" = "1" ] && SCHEME="https"

echo ""
echo "==> uPanel for JIDU Routers is installed!"
echo "    Open uPanel:   $SCHEME://$LAN_IP/upanel/"
echo "    LuCI fallback: $SCHEME://$LAN_IP/cgi-bin/luci"
echo "    Sign in with your router's OpenWrt admin (root) password."
echo "    Uninstall:     /usr/share/upanel/uninstall.sh"
