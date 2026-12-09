include $(TOPDIR)/rules.mk

PKG_NAME:=upanel
PKG_VERSION:=1.0.0
PKG_RELEASE:=1
PKG_LICENSE:=GPL-3.0-or-later
PKG_MAINTAINER:=Vinay Kumar (@vinaykrofficial)

include $(INCLUDE_DIR)/package.mk

define Package/upanel
  SECTION:=net
  CATEGORY:=Network
  SUBMENU:=Web Servers/Proxies
  TITLE:=uPanel for JIDU Routers (core web UI)
  URL:=https://github.com/vinaykrofficial/uPanel
  DEPENDS:=+uhttpd +uhttpd-mod-ubus +rpcd +rpcd-mod-file +rpcd-mod-luci +luci-lib-jsonc
  PKGARCH:=all
endef

define Package/upanel/description
  UniFi-inspired OpenWrt web interface for JIDU AX6000 (IPQ9554 / Filogic 830) routers
  featuring full LuCI parity, timed anti-lockout rollback, and Lookout JIDU telemetry.
endef

define Package/upanel-full
  SECTION:=net
  CATEGORY:=Network
  SUBMENU:=Web Servers/Proxies
  TITLE:=uPanel for JIDU Routers (full feature set)
  URL:=https://github.com/vinaykrofficial/uPanel
  DEPENDS:=+upanel +rpcd-mod-iwinfo +rpcd-mod-rpcsys +px5g +cgi-io +etherwake
  PKGARCH:=all
endef

define Package/upanel-full/description
  Meta-package pulling in uPanel core plus Wi-Fi scanning (iwinfo),
  sysupgrade/backup (rpc-sys + cgi-io), Wake-on-LAN (etherwake), and HTTPS support (px5g).
endef

define Build/Compile
endef

define Package/upanel/install
	$(INSTALL_DIR) $(1)/www/upanel
	$(CP) ./files/www/upanel/. $(1)/www/upanel/
	$(INSTALL_DIR) $(1)/usr/share/rpcd/acl.d
	$(INSTALL_DATA) ./files/usr/share/rpcd/acl.d/upanel.json $(1)/usr/share/rpcd/acl.d/upanel.json
	$(INSTALL_DIR) $(1)/usr/share/upanel
	$(INSTALL_BIN) ./files/usr/share/upanel/uninstall.sh $(1)/usr/share/upanel/uninstall.sh
	$(INSTALL_DIR) $(1)/etc/uci-defaults
	$(INSTALL_BIN) ./files/etc/uci-defaults/99-upanel $(1)/etc/uci-defaults/99-upanel
endef

define Package/upanel-full/install
	$(INSTALL_DIR) $(1)/etc/uci-defaults
	$(INSTALL_BIN) ./files-full/etc/uci-defaults/99-upanel-https $(1)/etc/uci-defaults/99-upanel-https
endef

define Package/upanel/postrm
#!/bin/sh
if [ -z "$${IPKG_INSTROOT}" ] && [ ! -e /www/upanel/index.html ]; then
	/etc/init.d/rpcd reload 2>/dev/null || true
	/etc/init.d/uhttpd reload 2>/dev/null || true
fi
exit 0
endef

$(eval $(call BuildPackage,upanel))
$(eval $(call BuildPackage,upanel-full))
