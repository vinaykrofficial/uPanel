include $(TOPDIR)/rules.mk

PKG_NAME:=upanel
PKG_VERSION:=1.0.0
PKG_RELEASE:=1
PKG_LICENSE:=GPL-3.0-or-later
PKGARCH:=all

include $(INCLUDE_DIR)/package.mk

define Package/upanel
  SECTION:=luci
  CATEGORY:=LuCI
  SUBMENU:=1. Collections
  TITLE:=uPanel for JIDU Routers (UniFi + Flux + Lookout OpenWrt UI)
  URL:=https://github.com/vinaykrofficial/uPanel
  DEPENDS:=+rpcd +uhttpd +rpcd-mod-file +rpcd-mod-iwinfo +rpcd-mod-luci +luci-lib-jsonc
endef

define Package/upanel/description
  UniFi-inspired OpenWrt web interface for JIDU AX6000 (IPQ9554 / Filogic 830) routers
  featuring full LuCI parity, timed anti-lockout rollback, and Lookout JIDU telemetry.
endef

define Build/Compile
endef

define Package/upanel/install
	$(INSTALL_DIR) $(1)/www/upanel
	$(CP) ./files/www/upanel/* $(1)/www/upanel/
	$(INSTALL_DIR) $(1)/usr/share/rpcd/acl.d
	$(INSTALL_DATA) ./files/usr/share/rpcd/acl.d/upanel.json $(1)/usr/share/rpcd/acl.d/upanel.json
	$(INSTALL_DIR) $(1)/etc/uci-defaults
	$(INSTALL_BIN) ./files/etc/uci-defaults/99-upanel $(1)/etc/uci-defaults/99-upanel
endef

$(eval $(call BuildPackage,upanel))
