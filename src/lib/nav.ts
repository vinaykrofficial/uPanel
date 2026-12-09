export interface NavItem {
  id: string;
  label: string;
  icon: string;
  defaultTab?: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export interface CategoryTab {
  id: string;
  label: string;
  badge?: string;
}

export interface CategoryDef {
  id: string;
  title: string;
  subtitle: string;
  tabs: CategoryTab[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Command Center',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: 'home', defaultTab: 'overview' },
      { id: 'topology', label: 'Topology & Ports', icon: 'topology', defaultTab: 'map' },
      { id: 'clients', label: 'Clients & Flows', icon: 'clients', defaultTab: 'devices' }
    ]
  },
  {
    label: 'Connectivity',
    items: [
      { id: 'wifi', label: 'Wi-Fi & Radios', icon: 'wifi', defaultTab: 'ssids' },
      { id: 'network', label: 'Network & Routing', icon: 'network', defaultTab: 'interfaces' }
    ]
  },
  {
    label: 'Protection & QoS',
    items: [
      { id: 'security', label: 'Firewall & AdGuard', icon: 'shield', defaultTab: 'firewall' },
      { id: 'traffic', label: 'Traffic, QoS & VPN', icon: 'qos', defaultTab: 'monitor' }
    ]
  },
  {
    label: 'Router & LuCI',
    items: [
      { id: 'system', label: 'System & Admin', icon: 'system', defaultTab: 'general' }
    ]
  }
];

export const CATEGORIES: Record<string, CategoryDef> = {
  dashboard: {
    id: 'dashboard',
    title: 'Dashboard',
    subtitle: 'JIDU router health, ISP telemetry, 30-day insights, geo-routing & full LuCI status overview',
    tabs: [
      { id: 'overview', label: 'UniFi Overview' },
      { id: 'insights', label: '30-Day Insights' },
      { id: 'geomap', label: 'Where Data Goes' },
      { id: 'luci-status', label: 'LuCI System Status' }
    ]
  },
  topology: {
    id: 'topology',
    title: 'Topology & Switch Ports',
    subtitle: 'Interactive ISP → JIDU Gateway → Radios & DSA Bridge-VLAN physical port matrix',
    tabs: [
      { id: 'map', label: 'Network Map' },
      { id: 'ports', label: 'DSA Ports & Switch' }
    ]
  },
  clients: {
    id: 'clients',
    title: 'Clients & Live Flows',
    subtitle: 'Connected stations, path trace, DNS/app activity, packet capture & real-time conntrack',
    tabs: [
      { id: 'devices', label: 'Client Devices' },
      { id: 'conntrack', label: 'Live Connections' }
    ]
  },
  wifi: {
    id: 'wifi',
    title: 'Wi-Fi, Radios & Mesh',
    subtitle: 'Complete LuCI Wireless parity (802.11r/k/v/w, SAE/OWE, RADIUS), channel scanner & room survey',
    tabs: [
      { id: 'ssids', label: 'Wi-Fi SSIDs' },
      { id: 'radios', label: 'Radio Hardware' },
      { id: 'guest-iot', label: 'Guest & IoT' },
      { id: 'scanner', label: 'Channel Scanner' },
      { id: 'coverage', label: 'Room Coverage' },
      { id: 'mesh', label: 'AP / Repeater / Mesh' }
    ]
  },
  network: {
    id: 'network',
    title: 'Network, VLANs & Routing',
    subtitle: 'Full LuCI Interfaces, Devices/Bridges, DHCP & dnsmasq, Segments, Multi-WAN, Routes & DDNS/IPv6',
    tabs: [
      { id: 'interfaces', label: 'Interfaces' },
      { id: 'devices', label: 'Devices & VLANs' },
      { id: 'dhcp-dns', label: 'DHCP & DNS (dnsmasq)' },
      { id: 'segments', label: 'Network Segments' },
      { id: 'wan', label: 'WAN & Multi-WAN' },
      { id: 'routing', label: 'Routing & ARP' },
      { id: 'ddns-ipv6', label: 'DDNS & IPv6' }
    ]
  },
  security: {
    id: 'security',
    title: 'Firewall, AdGuard & Protection',
    subtitle: 'Full fw4/nftables Zones, Port Forwards, Traffic/NAT Rules, DMZ, UPnP, AdGuard Home & Parental',
    tabs: [
      { id: 'firewall', label: 'Zones & General' },
      { id: 'portfwd', label: 'Port Forwards' },
      { id: 'rules', label: 'Traffic & NAT Rules' },
      { id: 'dmz-upnp', label: 'DMZ & UPnP' },
      { id: 'adguard', label: 'AdGuard & Adblock' },
      { id: 'parental', label: 'Parental Controls' }
    ]
  },
  traffic: {
    id: 'traffic',
    title: 'Traffic, QoS & VPN',
    subtitle: 'Real-time throughput, vnstat2/nlbwmon history, CAKE SQM QoS, WireGuard, OpenVPN & Tailscale',
    tabs: [
      { id: 'monitor', label: 'Live Monitor' },
      { id: 'usage', label: 'Usage History' },
      { id: 'qos', label: 'Smart Queue (SQM)' },
      { id: 'vpn', label: 'WireGuard & OpenVPN' },
      { id: 'tailscale', label: 'Tailscale' }
    ]
  },
  system: {
    id: 'system',
    title: 'System, Software & Diagnostics',
    subtitle: 'Full LuCI System, Administration, apk/opkg Packages, Startup/Cron, LEDs, Mounts, Sysupgrade & Logs',
    tabs: [
      { id: 'general', label: 'System & Clock' },
      { id: 'admin', label: 'Administration & SSH' },
      { id: 'software', label: 'Software (apk/opkg)' },
      { id: 'startup', label: 'Startup & Cron' },
      { id: 'leds-mounts', label: 'LEDs & Mount Points' },
      { id: 'backup', label: 'Backup & Firmware' },
      { id: 'diag', label: 'Diagnostics & Logs' },
      { id: 'wizard', label: 'Setup Wizard' }
    ]
  }
};

export interface QuickEntry {
  id: string;
  tab: string;
  label: string;
  cat: string;
  keywords: string;
}

export const QUICK_PAGES: QuickEntry[] = [
  { id: 'dashboard', tab: 'overview', label: 'UniFi Dashboard Overview', cat: 'Dashboard', keywords: 'home status cpu wan isp adguard' },
  { id: 'dashboard', tab: 'insights', label: '30-Day Insights & Outages', cat: 'Dashboard', keywords: 'uptime latency outage heatmap history' },
  { id: 'dashboard', tab: 'geomap', label: 'Where Your Data Goes (Geo/ASN)', cat: 'Dashboard', keywords: 'map globe countries cdn asn excitel jio' },
  { id: 'dashboard', tab: 'luci-status', label: 'LuCI System Status & Leases', cat: 'Dashboard', keywords: 'kernel memory overlay leases stations conntrack' },
  { id: 'topology', tab: 'map', label: 'Interactive Network Topology Map', cat: 'Topology', keywords: 'isp gateway diagram tree links' },
  { id: 'topology', tab: 'ports', label: 'DSA Switch Ports & Link Speeds', cat: 'Topology', keywords: 'lan1 lan2 lan3 lan4 wan 2.5gbe swconfig' },
  { id: 'clients', tab: 'devices', label: 'Client Devices & Inspector', cat: 'Clients', keywords: 'mac wol kick block pcap capture path trace' },
  { id: 'clients', tab: 'conntrack', label: 'Live Connections (Conntrack)', cat: 'Clients', keywords: 'flows nat sockets realtime connections' },
  { id: 'wifi', tab: 'ssids', label: 'Wi-Fi SSIDs & Security (802.11r/k/v/w)', cat: 'Wi-Fi', keywords: 'wpa3 sae owe radius macfilter isolate wmm' },
  { id: 'wifi', tab: 'radios', label: 'Radio Hardware (Channel, Width, TX Power)', cat: 'Wi-Fi', keywords: 'ath11k mt76 he160 htmode country distance rts frag' },
  { id: 'wifi', tab: 'guest-iot', label: 'Guest & IoT Isolated Wi-Fi', cat: 'Wi-Fi', keywords: 'qr guest iot smart home vlan' },
  { id: 'wifi', tab: 'scanner', label: 'Wi-Fi Channel Congestion Scanner', cat: 'Wi-Fi', keywords: 'iwinfo scan interference clearest channel' },
  { id: 'wifi', tab: 'coverage', label: 'Room Wi-Fi Coverage Tester', cat: 'Wi-Fi', keywords: 'median signal survey rssi rooms' },
  { id: 'wifi', tab: 'mesh', label: 'AP Mode, Repeater & Mesh (802.11s/dawn)', cat: 'Wi-Fi', keywords: 'ap sta wds extender dawn umdns' },
  { id: 'network', tab: 'interfaces', label: 'Network Interfaces (DHCP/PPPoE/Static)', cat: 'Network', keywords: 'wan lan wan6 mtu metric pppoe gateway' },
  { id: 'network', tab: 'devices', label: 'Devices, Bridges & DSA Bridge-VLANs', cat: 'Network', keywords: 'br-lan 802.1q stp igmp snooping bridge-vlan' },
  { id: 'network', tab: 'dhcp-dns', label: 'DHCP & DNS (dnsmasq / Static Leases / CNAME)', cat: 'Network', keywords: 'rebind dnssec tftp option 6 odhcpd hosts' },
  { id: 'network', tab: 'segments', label: 'Network Segments (VLAN + Subnet + Wi-Fi)', cat: 'Network', keywords: 'isolation lab work guest' },
  { id: 'network', tab: 'wan', label: 'WAN & Multi-WAN (mwan3)', cat: 'Network', keywords: 'failover load balance vlan tag isp' },
  { id: 'network', tab: 'routing', label: 'Static Routes, IP Rules & ARP Table', cat: 'Network', keywords: 'route route6 rule neigh gateway' },
  { id: 'network', tab: 'ddns-ipv6', label: 'Dynamic DNS & IPv6 Prefix Delegation', cat: 'Network', keywords: 'ddns ula slaac dhcpv6' },
  { id: 'security', tab: 'firewall', label: 'Firewall General, Zones & Flow Offloading', cat: 'Security', keywords: 'fw4 nftables synflood masq mss offloading' },
  { id: 'security', tab: 'portfwd', label: 'Port Forwarding (NAT Redirects)', cat: 'Security', keywords: 'hairpin reflection dnat' },
  { id: 'security', tab: 'rules', label: 'Traffic Rules & SNAT Rules', cat: 'Security', keywords: 'drop accept reject schedule snat' },
  { id: 'security', tab: 'dmz-upnp', label: 'DMZ Host & UPnP / NAT-PMP', cat: 'Security', keywords: 'miniupnpd leases secure mode' },
  { id: 'security', tab: 'adguard', label: 'AdGuard Home, Adblock & BanIP', cat: 'Security', keywords: 'doh dot safebrowsing filtering allowlist' },
  { id: 'security', tab: 'parental', label: 'Parental Controls & Device Pause', cat: 'Security', keywords: 'schedule bedtime pause block' },
  { id: 'traffic', tab: 'monitor', label: 'Live Traffic Monitor', cat: 'Traffic & VPN', keywords: 'realtime graph rx tx throughput' },
  { id: 'traffic', tab: 'usage', label: 'Usage History (vnstat2 / nlbwmon)', cat: 'Traffic & VPN', keywords: 'monthly daily bandwidth quota' },
  { id: 'traffic', tab: 'qos', label: 'Smart Queue QoS (CAKE / fq_codel SQM)', cat: 'Traffic & VPN', keywords: 'bufferbloat piece_of_cake overhead ecn' },
  { id: 'traffic', tab: 'vpn', label: 'WireGuard, OpenVPN & Policy Routing', cat: 'Traffic & VPN', keywords: 'keygen qr ovpn pbr tunnel' },
  { id: 'traffic', tab: 'tailscale', label: 'Tailscale Mesh VPN', cat: 'Traffic & VPN', keywords: 'exit node subnet router' },
  { id: 'system', tab: 'general', label: 'System Hostname, Timezone & NTP', cat: 'System', keywords: 'clock syslog conloglevel timeserver' },
  { id: 'system', tab: 'admin', label: 'Administration (Root Password, Dropbear SSH, uHTTPd)', cat: 'System', keywords: 'ssh keys https redirect port' },
  { id: 'system', tab: 'software', label: 'Software Packages (apk / opkg)', cat: 'System', keywords: 'install remove update feeds apps' },
  { id: 'system', tab: 'startup', label: 'Startup Services, rc.local & Cron Tasks', cat: 'System', keywords: 'init.d crontab schedule' },
  { id: 'system', tab: 'leds-mounts', label: 'LED Configuration & USB Mount Points (fstab)', cat: 'System', keywords: 'night mode netdev trigger uuid swap samba ksmbd dlna' },
  { id: 'system', tab: 'backup', label: 'Backup, Restore, Sysupgrade & Reset', cat: 'System', keywords: 'flash firmware firstboot keep files reboot' },
  { id: 'system', tab: 'diag', label: 'Diagnostics, Network Doctor & Logs', cat: 'System', keywords: 'ping traceroute nslookup logread dmesg' },
  { id: 'system', tab: 'wizard', label: 'JIDU Router Guided Setup Wizard', cat: 'System', keywords: 'first run onboarding setup' }
];

const TAB_MAP: Record<string, { id: string; tab: string }> = {};
for (const [catId, def] of Object.entries(CATEGORIES)) {
  for (const t of def.tabs) {
    if (!TAB_MAP[t.id]) TAB_MAP[t.id] = { id: catId, tab: t.id };
  }
}

export function resolveRoute(id: string, tab = ''): { id: string; tab: string } {
  if (id in CATEGORIES) {
    const def = CATEGORIES[id];
    const validTab = def.tabs.some((t) => t.id === tab) ? tab : def.tabs[0].id;
    return { id, tab: validTab };
  }
  if (id in TAB_MAP) {
    return TAB_MAP[id];
  }
  return { id: 'dashboard', tab: 'overview' };
}
