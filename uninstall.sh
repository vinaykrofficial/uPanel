#!/bin/sh
# Clean uninstaller for uPanel (leaves LuCI and existing router network configs untouched).
set -eu

[ "$(id -u)" = 0 ] || { echo "ERROR: run as root on the router" >&2; exit 1; }

echo "==> Removing uPanel for JIDU Routers..."

if command -v apk >/dev/null 2>&1; then
  apk del upanel-full upanel >/dev/null 2>&1 || true
  rm -f /etc/apk/repositories.d/upanel.list /etc/apk/keys/upanel.pem
elif command -v opkg >/dev/null 2>&1; then
  opkg remove upanel-full upanel >/dev/null 2>&1 || true
fi

rm -rf /www/upanel /usr/share/upanel
rm -f /usr/share/rpcd/acl.d/upanel.json /etc/uci-defaults/99-upanel /etc/uci-defaults/99-upanel-https /etc/config/upanel

/etc/init.d/rpcd reload >/dev/null 2>&1 || true
/etc/init.d/uhttpd reload >/dev/null 2>&1 || true

echo "==> uPanel removed cleanly. LuCI remains untouched at /cgi-bin/luci."
