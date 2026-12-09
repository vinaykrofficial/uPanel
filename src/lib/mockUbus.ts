// Stateful Mock OpenWrt ubus + UCI + Lookout JIDU backend for Vite dev & GitHub Pages demo (`VITE_MOCK=true`).
// Tree-shaken cleanly from router production builds (`npm run build`).

export const MOCK_ENABLED =
  typeof import.meta !== 'undefined' && import.meta.env
    ? import.meta.env.VITE_MOCK === 'true' ||
      (import.meta.env.DEV && import.meta.env.VITE_MOCK !== 'false')
    : false;

export interface MockClient {
  mac: string;
  ip: string;
  host: string;
  customName?: string;
  vendor: string;
  kind: 'phone' | 'laptop' | 'pc' | 'tv' | 'tablet' | 'iot' | 'gw' | 'game';
  wired: boolean;
  port?: string;
  band?: '5' | '2.4' | '6';
  ssid?: string;
  channel?: number;
  sig?: number;
  noise?: number;
  linkTx?: number;
  linkRx?: number;
  rxBytes: number;
  txBytes: number;
  downBps: number;
  upBps: number;
  retriesPct: number;
  uptimeSec: number;
  blocked: boolean;
  isYou?: boolean;
  via?: string;
  apps: [string, number][];
  doms: [string, number][];
  path: string[];
}

export const MOCK_CLIENTS: MockClient[] = [
  {
    mac: 'c8:7f:54:10:02:17', ip: '192.168.2.217', host: 'RYZEN-Workstation', vendor: 'ASUSTek',
    kind: 'pc', wired: true, port: 'lan2 (2.5GbE)', rxBytes: 84_210_400_000, txBytes: 14_320_100_000,
    downBps: 142_400_000, upBps: 18_500_000, retriesPct: 0.1, uptimeSec: 412800, blocked: false, isYou: true,
    apps: [['GitHub', 420], ['Steam', 310], ['Discord', 145], ['Cloudflare', 88]],
    doms: [['api.github.com', 210], ['cache8-del1.steamcontent.com', 420], ['gateway.discord.gg', 65], ['www.cloudflare.com', 40]],
    path: ['RYZEN-Workstation (192.168.2.217)', 'br-lan · lan2 (2.5G Full Duplex)', 'Jidu AX6000 (192.168.2.1)', 'wan · Excitel Fiber (203.0.113.47)']
  },
  {
    mac: '96:bf:af:10:01:24', ip: '192.168.2.124', host: 'Galaxy-S23', vendor: 'Samsung',
    kind: 'phone', wired: false, band: '5', ssid: 'JIDU-AX6000-5G', channel: 36, sig: -49, noise: -93,
    linkTx: 2401.9, linkRx: 1729.6, rxBytes: 18_450_000_000, txBytes: 3_120_000_000,
    downBps: 28_600_000, upBps: 4_100_000, retriesPct: 1.4, uptimeSec: 94200, blocked: false,
    apps: [['YouTube', 280], ['WhatsApp', 190], ['Instagram', 140], ['Google', 96]],
    doms: [['www.google.com', 142], ['api.whatsapp.net', 64], ['i.instagram.com', 52], ['play.googleapis.com', 29]],
    path: ['Galaxy-S23 (192.168.2.124)', 'phy0-ap0 · 5 GHz Ch 36 (160 MHz)', 'Jidu AX6000 (192.168.2.1)', 'wan · Excitel Fiber']
  },
  {
    mac: '62:be:31:10:03:05', ip: '192.168.2.105', host: 'MacBook-Pro-M3', vendor: 'Apple',
    kind: 'laptop', wired: false, band: '5', ssid: 'JIDU-AX6000-5G', channel: 36, sig: -55, noise: -93,
    linkTx: 1200.9, linkRx: 960.4, rxBytes: 24_900_000_000, txBytes: 6_840_000_000,
    downBps: 18_200_000, upBps: 3_400_000, retriesPct: 1.8, uptimeSec: 182400, blocked: false,
    apps: [['GitHub', 240], ['Claude', 190], ['iCloud', 110], ['Spotify', 84]],
    doms: [['api.anthropic.com', 190], ['github.com', 96], ['gateway.icloud.com', 41], ['open.spotify.com', 28]],
    path: ['MacBook-Pro-M3 (192.168.2.105)', 'phy0-ap0 · 5 GHz Ch 36 (160 MHz)', 'Jidu AX6000 (192.168.2.1)', 'wan · Excitel Fiber']
  },
  {
    mac: '38:9b:73:10:04:08', ip: '192.168.2.108', host: 'Living-Room-TCL-TV', vendor: 'TCL',
    kind: 'tv', wired: false, band: '5', ssid: 'JIDU-AX6000-5G', channel: 36, sig: -47, noise: -93,
    linkTx: 866.7, linkRx: 650.0, rxBytes: 56_100_000_000, txBytes: 1_900_000_000,
    downBps: 24_100_000, upBps: 850_000, retriesPct: 0.9, uptimeSec: 521000, blocked: false,
    apps: [['YouTube', 540], ['Netflix', 320], ['Prime Video', 120]],
    doms: [['www.youtube.com', 180], ['rr4---sn-ci5gup.googlevideo.com', 155], ['www.netflix.com', 45]],
    path: ['Living-Room-TCL-TV (192.168.2.108)', 'phy0-ap0 · 5 GHz Ch 36', 'Jidu AX6000 (192.168.2.1)', 'wan · Excitel Fiber']
  },
  {
    mac: 'ce:fd:95:10:05:48', ip: '192.168.2.148', host: 'OnePlus-Nord', vendor: 'OnePlus',
    kind: 'phone', wired: false, band: '5', ssid: 'JIDU-AX6000-5G', channel: 36, sig: -61, noise: -93,
    linkTx: 866.7, linkRx: 650.0, rxBytes: 9_800_000_000, txBytes: 1_400_000_000,
    downBps: 4_200_000, upBps: 720_000, retriesPct: 2.3, uptimeSec: 48200, blocked: false,
    apps: [['Instagram', 160], ['WhatsApp', 94], ['YouTube', 82]],
    doms: [['i.instagram.com', 88], ['g.whatsapp.net', 54], ['www.youtube.com', 40]],
    path: ['OnePlus-Nord (192.168.2.148)', 'phy0-ap0 · 5 GHz Ch 36', 'Jidu AX6000 (192.168.2.1)', 'wan · Excitel Fiber']
  },
  {
    mac: 'b0:4e:26:10:06:10', ip: '192.168.2.110', host: 'Studio-AP-Archer', vendor: 'TP-Link',
    kind: 'gw', wired: true, port: 'lan4 (1GbE)', rxBytes: 31_500_000_000, txBytes: 8_900_000_000,
    downBps: 14_800_000, upBps: 2_300_000, retriesPct: 0.2, uptimeSec: 521000, blocked: false,
    apps: [['Microsoft', 120], ['GitHub', 74]],
    doms: [['ntp.ubuntu.com', 18]],
    path: ['Studio-AP-Archer (192.168.2.110)', 'br-lan · lan4 (1G Full Duplex)', 'Jidu AX6000 (192.168.2.1)', 'wan · Excitel Fiber']
  },
  {
    mac: '70:4f:57:10:07:11', ip: '192.168.2.111', host: 'Studio-Dell-Laptop', vendor: 'Dell',
    kind: 'laptop', wired: true, port: 'lan4 (1GbE)', via: 'Studio-AP-Archer', rxBytes: 12_100_000_000, txBytes: 3_400_000_000,
    downBps: 11_200_000, upBps: 1_900_000, retriesPct: 0.4, uptimeSec: 36400, blocked: false,
    apps: [['Microsoft', 190], ['GitHub', 110], ['Google', 65]],
    doms: [['teams.microsoft.com', 48], ['github.com', 74], ['www.google.com', 33]],
    path: ['Studio-Dell-Laptop (192.168.2.111)', 'Studio-AP-Archer', 'br-lan · lan4 (1G)', 'Jidu AX6000 (192.168.2.1)']
  },
  {
    mac: 'd6:49:3c:10:08:12', ip: '192.168.2.112', host: 'Kitchen-iPad', vendor: 'Apple',
    kind: 'tablet', wired: false, band: '5', ssid: 'JIDU-AX6000-5G', channel: 36, sig: -66, noise: -93,
    linkTx: 866.7, linkRx: 720.6, rxBytes: 7_200_000_000, txBytes: 980_000_000,
    downBps: 1_850_000, upBps: 310_000, retriesPct: 3.1, uptimeSec: 72400, blocked: false,
    apps: [['YouTube', 95], ['Spotify', 48], ['iCloud', 30]],
    doms: [['www.youtube.com', 52], ['open.spotify.com', 18], ['gateway.icloud.com', 20]],
    path: ['Kitchen-iPad (192.168.2.112)', 'phy0-ap0 · 5 GHz Ch 36', 'Jidu AX6000 (192.168.2.1)', 'wan · Excitel Fiber']
  },
  {
    mac: '3e:72:1f:10:09:15', ip: '192.168.2.115', host: 'Bedroom-Nest-Mini', vendor: 'Google',
    kind: 'iot', wired: false, band: '2.4', ssid: 'JIDU-IoT-2.4G', channel: 6, sig: -72, noise: -90,
    linkTx: 144.4, linkRx: 72.2, rxBytes: 1_900_000_000, txBytes: 420_000_000,
    downBps: 580_000, upBps: 92_000, retriesPct: 4.5, uptimeSec: 521000, blocked: false,
    apps: [['Google', 82], ['Spotify', 45]],
    doms: [['clients3.google.com', 26], ['open.spotify.com', 19]],
    path: ['Bedroom-Nest-Mini (192.168.2.115)', 'phy1-ap0 · 2.4 GHz Ch 6', 'Jidu AX6000 (192.168.2.1)', 'wan · Excitel Fiber']
  },
  {
    mac: 'd8:d6:68:10:10:19', ip: '192.168.2.119', host: 'Hallway-Smart-Plug', vendor: 'Tuya',
    kind: 'iot', wired: false, band: '2.4', ssid: 'JIDU-IoT-2.4G', channel: 6, sig: -59, noise: -90,
    linkTx: 58.5, linkRx: 21.7, rxBytes: 84_000_000, txBytes: 31_000_000,
    downBps: 12_000, upBps: 4_800, retriesPct: 1.9, uptimeSec: 521000, blocked: false,
    apps: [['Tuya', 24]],
    doms: [['a1.tuyain.com', 12]],
    path: ['Hallway-Smart-Plug (192.168.2.119)', 'phy1-ap0 · 2.4 GHz Ch 6', 'Jidu AX6000 (192.168.2.1)', 'wan · Excitel Fiber']
  },
  {
    mac: 'a4:5e:60:10:11:33', ip: '192.168.2.133', host: 'TrueNAS-Home', vendor: 'Intel',
    kind: 'pc', wired: true, port: 'lan1 (1GbE)', rxBytes: 142_000_000_000, txBytes: 98_400_000_000,
    downBps: 8_400_000, upBps: 12_200_000, retriesPct: 0, uptimeSec: 521000, blocked: false,
    apps: [['Cloudflare', 120], ['Tailscale', 64]],
    doms: [['registry-1.docker.io', 44], ['controlplane.tailscale.com', 22]],
    path: ['TrueNAS-Home (192.168.2.133)', 'br-lan · lan1 (1G Full Duplex)', 'Jidu AX6000 (192.168.2.1)', 'wan · Excitel Fiber']
  },
  {
    mac: 'e8:48:b8:10:12:41', ip: '192.168.2.141', host: 'PS5-Console', vendor: 'Sony',
    kind: 'game', wired: true, port: 'lan3 (1GbE)', rxBytes: 64_000_000_000, txBytes: 4_100_000_000,
    downBps: 420_000, upBps: 110_000, retriesPct: 0, uptimeSec: 12400, blocked: false,
    apps: [['PlayStation', 110]],
    doms: [['gs2.ww.prod.dl.playstation.net', 34]],
    path: ['PS5-Console (192.168.2.141)', 'br-lan · lan3 (1G Full Duplex)', 'Jidu AX6000 (192.168.2.1)', 'wan · Excitel Fiber']
  }
];

const INITIAL_UCI: Record<string, Record<string, any>> = {
  system: {
    '@system[0]': {
      '.type': 'system',
      hostname: 'Jidu-AX6000',
      description: 'Jidu AX6000 Main Gateway (Model 6411)',
      notes: 'Primary fiber gateway on 192.168.2.1 (ONT upstream on 192.168.1.1)',
      timezone: 'IST-5:30',
      zonename: 'Asia/Kolkata',
      log_size: '128',
      log_ip: '',
      log_port: '514',
      log_proto: 'udp',
      conloglevel: '7',
      cronloglevel: '5',
      ttylogin: '0',
      urandom_seed: '0'
    },
    ntp: {
      '.type': 'timeserver',
      enabled: '1',
      enable_server: '0',
      server: ['0.openwrt.pool.ntp.org', '1.openwrt.pool.ntp.org', '2.openwrt.pool.ntp.org', 'time.cloudflare.com']
    },
    led_status: {
      '.type': 'led', name: 'Status LED (Blue)', sysfs: 'blue:status', default: '1', trigger: 'netdev', dev: 'wan', mode: ['link', 'tx', 'rx'], interval: '50'
    },
    led_wan: {
      '.type': 'led', name: 'WAN Activity (Green)', sysfs: 'green:wan', default: '0', trigger: 'netdev', dev: 'wan', mode: ['link', 'rx'], interval: '60'
    },
    led_wifi5: {
      '.type': 'led', name: '5 GHz Radio (White)', sysfs: 'white:wlan5g', default: '0', trigger: 'phy0tpt', dev: '', mode: [], interval: '50'
    }
  },
  network: {
    globals: { '.type': 'globals', ula_prefix: 'fd42:98ab:12cd::/48', packet_steering: '1' },
    loopback: { '.type': 'interface', device: 'lo', proto: 'static', ipaddr: '127.0.0.1', netmask: '255.0.0.0' },
    cfg_br_lan: {
      '.type': 'device', name: 'br-lan', type: 'bridge',
      ports: ['lan1', 'lan2', 'lan3', 'lan4'], stp: '0', igmp_snooping: '1', multicast_querier: '0', mtu: '1500', ipv6: '1', vlan_filtering: '1'
    },
    bvlan_1: { '.type': 'bridge-vlan', device: 'br-lan', vlan: '1', ports: ['lan1:u*', 'lan2:u*', 'lan3:u*', 'lan4:u*'] },
    bvlan_20: { '.type': 'bridge-vlan', device: 'br-lan', vlan: '20', ports: ['lan4:t'] },
    lan: {
      '.type': 'interface', device: 'br-lan.1', proto: 'static', ipaddr: '192.168.2.1', netmask: '255.255.255.0',
      ip6assign: '60', auto: '1', force_link: '1', metric: '0', mtu: '1500', delegate: '1'
    },
    iot_net: {
      '.type': 'interface', device: 'br-lan.20', proto: 'static', ipaddr: '192.168.20.1', netmask: '255.255.255.0',
      auto: '1', force_link: '1', metric: '0', mtu: '1500'
    },
    wan: {
      '.type': 'interface', device: 'wan', proto: 'dhcp', auto: '1', defaultroute: '1', peerdns: '0',
      dns: ['1.1.1.1', '9.9.9.9'], metric: '10', mtu: '1500', ipv6: '1'
    },
    wan6: {
      '.type': 'interface', device: 'wan', proto: 'dhcpv6', reqaddress: 'try', reqprefix: 'auto', auto: '1', disabled: '0'
    },
    wg0: {
      '.type': 'interface', proto: 'wireguard', private_key: 'uMockPrivateKeyKeepSecretDoNotExposeOnLiveRouter=',
      listen_port: '51820', addresses: ['10.14.0.1/24'], mtu: '1420', auto: '1'
    },
    wgpeer_phone: {
      '.type': 'wireguard_wg0', description: 'Galaxy S23 Mobile', public_key: 'xK9sL2mP8qR4vT7yW1zA3cE5gH7jK9mN1pQ3sU5vX2k=',
      allowed_ips: ['10.14.0.2/32'], persistent_keepalive: '25', route_allowed_ips: '1'
    },
    route_nas: {
      '.type': 'route', interface: 'lan', target: '10.88.0.0', netmask: '255.255.255.0', gateway: '192.168.2.133', metric: '10', onlink: '0', type: 'unicast'
    }
  },
  dhcp: {
    '@dnsmasq[0]': {
      '.type': 'dnsmasq', domainneeded: '1', boguspriv: '1', filterwin2k: '0', localise_queries: '1',
      rebind_protection: '1', rebind_localhost: '1', local: '/lan/', domain: 'lan', expandhosts: '1',
      nonegcache: '0', authoritative: '1', readethers: '1', leasefile: '/tmp/dhcp.leases',
      resolvfile: '/tmp/resolv.conf.d/resolv.conf.auto', noresolv: '0', localservice: '1',
      ednspacket_max: '1232', cachesize: '4096', min_cache_ttl: '60', max_ttl: '86400',
      logqueries: '1', dnssec: '1', strictorder: '0', allservers: '0', sequential_ip: '0',
      enable_tftp: '0', tftp_root: '/srv/tftp', dhcp_boot: '', port: '53',
      server: ['127.0.0.1#5353']
    },
    lan: {
      '.type': 'dhcp', interface: 'lan', start: '100', limit: '150', leasetime: '12h',
      ignore: '0', force: '1', dynamicdhcp: '1', dhcpv6: 'server', ra: 'server', ra_slaac: '1',
      ra_flags: ['managed-config', 'other-config'], dhcp_option: ['6,192.168.2.1']
    },
    iot_net: {
      '.type': 'dhcp', interface: 'iot_net', start: '50', limit: '150', leasetime: '6h',
      ignore: '0', force: '0', dynamicdhcp: '1', dhcpv6: 'disabled', ra: 'disabled'
    },
    wan: { '.type': 'dhcp', interface: 'wan', ignore: '1' },
    odhcpd: { '.type': 'odhcpd', maindhcp: '0', leasefile: '/tmp/hosts/odhcpd', leasetrigger: '/usr/sbin/odhcpd-update', loglevel: '4' },
    host_nas: { '.type': 'host', name: 'TrueNAS-Home', mac: 'a4:5e:60:10:11:33', ip: '192.168.2.133', leasetime: 'infinite', dns: '1' },
    host_pc: { '.type': 'host', name: 'RYZEN-Workstation', mac: 'c8:7f:54:10:02:17', ip: '192.168.2.217', leasetime: '24h', dns: '1' },
    dom_router: { '.type': 'domain', name: 'router.lan', ip: '192.168.2.1' },
    dom_adguard: { '.type': 'domain', name: 'dns.lan', ip: '192.168.2.1' },
    cname_nas: { '.type': 'cname', cname: 'files.lan', target: 'TrueNAS-Home.lan' }
  },
  wireless: {
    radio0: {
      '.type': 'wifi-device', type: 'mac80211', path: 'platform/soc/c000000.wifi', band: '5g',
      channel: '36', htmode: 'HE160', country: 'IN', txpower: '24', cell_density: '0',
      disabled: '0', distance: '0', frag: '2346', rts: '2347', legacy_rates: '0'
    },
    default_radio0: {
      '.type': 'wifi-iface', device: 'radio0', mode: 'ap', network: 'lan', ssid: 'JIDU-AX6000-5G',
      encryption: 'sae-mixed', key: 'JiduFiber@2026', hidden: '0', isolate: '0', wmm: '1',
      ieee80211r: '1', mobility_domain: '4a59', ft_over_ds: '1', ieee80211k: '1', bss_transition: '1',
      ieee80211w: '1', disassoc_low_ack: '1', macfilter: 'disable', maclist: [],
      dtim_period: '2', beacon_int: '100', multicast_to_unicast: '1', wps_pushbutton: '0'
    },
    radio1: {
      '.type': 'wifi-device', type: 'mac80211', path: 'platform/soc/c000000.wifi+1', band: '2g',
      channel: '6', htmode: 'HE40', country: 'IN', txpower: '20', cell_density: '0',
      disabled: '0', distance: '0', frag: '2346', rts: '2347', legacy_rates: '0'
    },
    default_radio1: {
      '.type': 'wifi-iface', device: 'radio1', mode: 'ap', network: 'lan', ssid: 'JIDU-AX6000-2.4G',
      encryption: 'sae-mixed', key: 'JiduFiber@2026', hidden: '0', isolate: '0', wmm: '1',
      ieee80211r: '1', mobility_domain: '4a59', ft_over_ds: '1', ieee80211k: '1', bss_transition: '1',
      ieee80211w: '1', disassoc_low_ack: '1', macfilter: 'disable', maclist: [],
      dtim_period: '2', beacon_int: '100', multicast_to_unicast: '0'
    },
    iot_radio1: {
      '.type': 'wifi-iface', device: 'radio1', mode: 'ap', network: 'iot_net', ssid: 'JIDU-IoT-2.4G',
      encryption: 'psk2', key: 'SmartHomeIoT99', hidden: '0', isolate: '1', wmm: '1',
      ieee80211w: '0', disassoc_low_ack: '1', macfilter: 'disable', maclist: []
    }
  },
  firewall: {
    '@defaults[0]': {
      '.type': 'defaults', synflood_protect: '1', drop_invalid: '1', input: 'REJECT', output: 'ACCEPT',
      forward: 'REJECT', flow_offloading: '1', flow_offloading_hw: '1', disable_ipv6: '0'
    },
    zone_lan: {
      '.type': 'zone', name: 'lan', input: 'ACCEPT', output: 'ACCEPT', forward: 'ACCEPT',
      masq: '0', mtu_fix: '0', network: ['lan'], log: '0'
    },
    zone_wan: {
      '.type': 'zone', name: 'wan', input: 'REJECT', output: 'ACCEPT', forward: 'REJECT',
      masq: '1', mtu_fix: '1', network: ['wan', 'wan6'], log: '0'
    },
    zone_iot: {
      '.type': 'zone', name: 'iot', input: 'REJECT', output: 'ACCEPT', forward: 'REJECT',
      masq: '0', network: ['iot_net'], log: '0'
    },
    fwd_lan_wan: { '.type': 'forwarding', src: 'lan', dest: 'wan' },
    fwd_iot_wan: { '.type': 'forwarding', src: 'iot', dest: 'wan' },
    redir_plex: {
      '.type': 'redirect', name: 'Plex Media Server', target: 'DNAT', src: 'wan', src_dport: '32400',
      dest: 'lan', dest_ip: '192.168.2.133', dest_port: '32400', proto: ['tcp'], reflection: '1', enabled: '1'
    },
    redir_wg: {
      '.type': 'redirect', name: 'Allow-WireGuard-Input', target: 'DNAT', src: 'wan', src_dport: '51820',
      dest: 'lan', dest_ip: '192.168.2.1', dest_port: '51820', proto: ['udp'], reflection: '0', enabled: '0'
    },
    rule_wg: {
      '.type': 'rule', name: 'Allow-WireGuard', src: 'wan', dest_port: '51820', proto: ['udp'], target: 'ACCEPT', family: 'any', enabled: '1'
    },
    rule_iot_dns: {
      '.type': 'rule', name: 'Allow-IoT-DNS', src: 'iot', dest_port: '53', proto: ['tcp', 'udp'], target: 'ACCEPT', family: 'ipv4', enabled: '1'
    },
    rule_dhcp_renew: {
      '.type': 'rule', name: 'Allow-DHCP-Renew', src: 'wan', proto: ['udp'], src_port: '67', dest_port: '68', target: 'ACCEPT', family: 'ipv4', enabled: '1'
    }
  },
  dropbear: {
    '@dropbear[0]': { '.type': 'dropbear', PasswordAuth: 'on', RootPasswordAuth: 'on', Port: '22', Interface: 'lan', GatewayPorts: 'off' }
  },
  uhttpd: {
    main: {
      '.type': 'uhttpd', listen_http: ['0.0.0.0:80', '[::]:80'], listen_https: ['0.0.0.0:443', '[::]:443'],
      redirect_https: '0', home: '/www', rfc1918_filter: '1', max_requests: '3', max_connections: '100',
      cert: '/etc/uhttpd.crt', key: '/etc/uhttpd.key', script_timeout: '60', network_timeout: '30'
    }
  },
  sqm: {
    wan: {
      '.type': 'queue', interface: 'wan', enabled: '1', download: '285000', upload: '285000',
      qdisc: 'cake', script: 'piece_of_cake.qos', linklayer: 'ethernet', overhead: '44',
      squash_dscp: '1', squash_ingress: '1', ingress_ecn: 'ECN', egress_ecn: 'NOECN',
      qdisc_advanced: '1', itarget: 'auto', etarget: 'auto'
    }
  },
  upnpd: {
    config: { '.type': 'upnpd', enabled: '1', enable_natpmp: '1', enable_upnp: '1', secure_mode: '1', log_output: '0', download: '300000', upload: '300000', internal_iface: 'lan', external_iface: 'wan' }
  },
  ddns: {
    myddns_ipv4: {
      '.type': 'service', enabled: '1', service_name: 'duckdns.org', lookup_host: 'jidu-home.duckdns.org',
      domain: 'jidu-home.duckdns.org', username: 'jidu-home', password: 'duckdns-demo-token',
      interface: 'wan', ip_source: 'network', ip_network: 'wan', use_https: '1', check_interval: '10', force_interval: '72'
    }
  },
  mwan3: {
    globals: { '.type': 'globals', mmx_mask: '0x3F00' },
    wan: { '.type': 'interface', enabled: '1', initial_state: 'online', family: 'ipv4', track_ip: ['1.1.1.1', '8.8.8.8'], reliability: '1', count: '1', timeout: '2', interval: '5', down: '3', up: '3' },
    wanb: { '.type': 'interface', enabled: '0', initial_state: 'online', family: 'ipv4', track_ip: ['9.9.9.9'], reliability: '1', count: '1', timeout: '2', interval: '5', down: '3', up: '3' }
  },
  adblock: {
    global: { '.type': 'adblock', adb_enabled: '1', adb_dns: 'dnsmasq', adb_fetchutil: 'uclient-fetch', adb_trigger: 'wan', adb_safesearch: '0', adb_dnsflush: '1', adb_sources: ['adaway', 'stevenblack', 'oisd_small'] }
  },
  banip: {
    global: { '.type': 'banip', ban_enabled: '0', ban_trigger: 'wan', ban_fetchutil: 'uclient-fetch', ban_protov4: '1', ban_protov6: '1', ban_feeds: ['threat', 'debl', 'tor'] }
  },
  fstab: {
    '@global[0]': { '.type': 'global', anon_swap: '0', anon_mount: '1', auto_swap: '1', auto_mount: '1', delay_root: '5', check_fs: '0' },
    usb_data: { '.type': 'mount', uuid: '8c4f19a2-7b33-4d21-9e12-5a7c0192b411', target: '/mnt/sda1', fstype: 'ext4', options: 'rw,noatime', enabled: '1', enabled_fsck: '1' }
  },
  adguardhome: {
    config: {
      '.type': 'adguardhome', enabled: '1', running: '1', protection: '1', filtering: '1',
      safebrowsing: '1', parental: '0', safesearch: '0', querylog: '1',
      upstreams: ['https://dns.cloudflare.com/dns-query', 'https://dns.quad9.net/dns-query']
    }
  },
  upanel: {
    main: {
      '.type': 'upanel', enabled: '1', port: '8443', night_mode: '0', night_start: '23:00', night_end: '06:30',
      isp_name: 'Excitel Broadband', isp_org: 'AS132215 Excitel', home_cc: 'IN'
    }
  }
};

let MOCK_COMMITTED: Record<string, Record<string, any>> = structuredClone(INITIAL_UCI);
let MOCK_STAGED: Record<string, Record<string, any>> = structuredClone(INITIAL_UCI);
let MOCK_CHANGES: Record<string, any[][]> = {};
let MOCK_BACKUP_COMMITTED: Record<string, Record<string, any>> | null = null;

// Mutable files for /etc/crontabs/root, /etc/sysupgrade.conf, /etc/dropbear/authorized_keys, /etc/rc.local, /etc/adblock/adblock.allowlist
const MOCK_FILES: Record<string, string> = {
  '/etc/crontabs/root': '0 4 * * 0 /etc/init.d/adblock reload\n0 3 * * 1 /sbin/reboot # Weekly maintenance (disabled)\n',
  '/etc/sysupgrade.conf': '/etc/upanel/\n/etc/lookout/\n/etc/adguardhome/\n/etc/dropbear/authorized_keys\n',
  '/etc/dropbear/authorized_keys': 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIUpanelJiduAdminKeyDemo vinay@workstation\n',
  '/etc/rc.local': '# Put your custom commands here that should be executed once\n# the system init finished. By default this file does nothing.\n\nexit 0\n',
  '/etc/adblock/adblock.allowlist': 's.youtube.com\nanalytics.local\n',
  '/etc/adblock/adblock.blacklist': 'ads.example-tracker.com\ntelemetry.badhost.net\n',
  '/etc/apk/repositories': 'https://downloads.openwrt.org/releases/25.12.6/packages/aarch64_cortex-a53/base/packages.adb\nhttps://downloads.openwrt.org/releases/25.12.6/packages/aarch64_cortex-a53/luci/packages.adb\nhttps://vinaykrofficial.github.io/uPanel/apk/packages.adb\n',
  '/proc/sys/net/netfilter/nf_conntrack_count': '1248\n',
  '/proc/sys/net/netfilter/nf_conntrack_max': '65536\n',
  '/sys/class/thermal/thermal_zone0/temp': '51400\n',
  '/proc/mounts': '/dev/root /rom squashfs ro,relatime 0 0\noverlayfs:/overlay /overlay overlay rw,noatime 0 0\ntmpfs /tmp tmpfs rw,nosuid,nodev 0 0\n/dev/sda1 /mnt/sda1 ext4 rw,noatime 0 0\n',
  '/var/run/miniupnpd.leases': 'TCP:3074:192.168.2.141:3074:PlayStation5-Party:43200\nUDP:3478:192.168.2.217:3478:Discord-Voice:28100\n'
};

export const MOCK_SERVICES: Record<string, { start: number; running: boolean; enabled: boolean }> = {
  network: { start: 20, running: true, enabled: true },
  firewall: { start: 19, running: true, enabled: true },
  dnsmasq: { start: 19, running: true, enabled: true },
  odhcpd: { start: 35, running: true, enabled: true },
  dropbear: { start: 19, running: true, enabled: true },
  uhttpd: { start: 50, running: true, enabled: true },
  adguardhome: { start: 60, running: true, enabled: true },
  sqm: { start: 50, running: true, enabled: true },
  miniupnpd: { start: 94, running: true, enabled: true },
  adblock: { start: 30, running: true, enabled: true },
  ddns: { start: 95, running: true, enabled: true },
  cron: { start: 50, running: true, enabled: true },
  ksmbd: { start: 98, running: true, enabled: false },
  tailscale: { start: 99, running: true, enabled: true },
  upanel: { start: 85, running: true, enabled: true }
};

export const MOCK_PACKAGES = [
  { name: 'upanel-full', version: '1.0.3-r1', installed: true, size: '284 KB', desc: 'uPanel UniFi-inspired Router UI + HTTPS + Telemetry' },
  { name: 'adguardhome', version: '0.107.56-r1', installed: true, size: '11.4 MB', desc: 'Network-wide ads & trackers blocking DNS server' },
  { name: 'sqm-scripts', version: '1.6.0-r1', installed: true, size: '24 KB', desc: 'Smart Queue Management (CAKE / fq_codel)' },
  { name: 'wireguard-tools', version: '1.0.20250521', installed: true, size: '68 KB', desc: 'Fast, modern, secure VPN tunnel utilities' },
  { name: 'luci-app-sqm', version: '25.12.6', installed: true, size: '18 KB', desc: 'LuCI Support for SQM' },
  { name: 'adblock', version: '4.3.2-r1', installed: true, size: '42 KB', desc: 'Powerful adblock script to block ad/abuse domains via dnsmasq' },
  { name: 'banip', version: '1.5.0-r1', installed: false, size: '38 KB', desc: 'Ban IP addresses via nftables sets' },
  { name: 'tailscale', version: '1.78.1-r1', installed: true, size: '14.2 MB', desc: 'Zero-config WireGuard mesh VPN' },
  { name: 'mwan3', version: '2.11.16-r1', installed: false, size: '61 KB', desc: 'Multi-WAN load balancing and failover' },
  { name: 'miniupnpd-nftables', version: '2.3.7-r1', installed: true, size: '94 KB', desc: 'Lightweight UPnP IGD & NAT-PMP daemon' },
  { name: 'ksmbd-server', version: '3.5.3-r1', installed: false, size: '188 KB', desc: 'In-kernel SMB3 file server' },
  { name: 'ddns-scripts', version: '2.8.2-r42', installed: true, size: '45 KB', desc: 'Dynamic DNS client scripts' },
  { name: 'tcpdump', version: '4.99.5-r1', installed: true, size: '380 KB', desc: 'Packet capture analyzer for client diagnostics' },
  { name: 'etherwake', version: '1.09-r5', installed: true, size: '14 KB', desc: 'Wake-on-LAN magic packet utility' },
  { name: 'vnstat2', version: '2.12-r1', installed: true, size: '132 KB', desc: 'Console network traffic monitor database' }
];

export const MOCK_ROOMS = [
  { name: 'Living Room (Router)', band5: -38, band24: -32, linkMbps: 2401, pingMs: 2.1, updated: '2h ago' },
  { name: 'Master Bedroom', band5: -56, band24: -48, linkMbps: 1441, pingMs: 3.4, updated: '2h ago' },
  { name: 'Work Studio', band5: -52, band24: -44, linkMbps: 1729, pingMs: 2.8, updated: '1d ago' },
  { name: 'Kitchen', band5: -65, band24: -54, linkMbps: 866, pingMs: 4.9, updated: '3d ago' },
  { name: 'Balcony', band5: -76, band24: -63, linkMbps: 288, pingMs: 8.2, updated: '3d ago' }
];

const startEpoch = Math.floor(Date.now() / 1000) - 6 * 86400 - 15420;
let seqId = 100;

function recordChange(cfg: string, tuple: any[]) {
  if (!MOCK_CHANGES[cfg]) MOCK_CHANGES[cfg] = [];
  MOCK_CHANGES[cfg].push(tuple);
}

export function getMockClients(): MockClient[] {
  return MOCK_CLIENTS;
}

export function getMockFiles() {
  return MOCK_FILES;
}

const MOCK_IFACE_STATS: Record<string, { rx: number; tx: number }> = {
  'br-lan': { rx: 284_900_120_000, tx: 412_880_450_000 },
  wan: { rx: 392_100_000_000, tx: 61_400_000_000 },
  lan1: { rx: 98_400_000_000, tx: 142_000_000_000 },
  lan2: { rx: 14_320_000_000, tx: 84_210_000_000 },
  lan3: { rx: 4_100_000_000, tx: 64_000_000_000 },
  lan4: { rx: 12_300_000_000, tx: 43_600_000_000 },
  'phy0-ap0': { rx: 18_100_000_000, tx: 112_400_000_000 },
  'phy1-ap0': { rx: 2_400_000_000, tx: 8_900_000_000 },
  wg0: { rx: 6_200_000_000, tx: 5_100_000_000 }
};

export function advanceMockCounters(dtSec: number, clients: MockClient[]) {
  if (dtSec <= 0) return;
  let wanDown = 0;
  let wanUp = 0;
  let ap5Down = 0;
  let ap5Up = 0;
  let ap24Down = 0;
  let ap24Up = 0;

  for (const c of clients) {
    if (c.blocked) continue;
    wanDown += c.downBps;
    wanUp += c.upBps;
    if (!c.wired && c.band === '5') {
      ap5Down += c.downBps;
      ap5Up += c.upBps;
    } else if (!c.wired && c.band === '2.4') {
      ap24Down += c.downBps;
      ap24Up += c.upBps;
    }
    if (c.wired && c.port) {
      const pKey = c.port.split(' ')[0];
      if (MOCK_IFACE_STATS[pKey]) {
        MOCK_IFACE_STATS[pKey].tx += Math.round((c.downBps / 8) * dtSec);
        MOCK_IFACE_STATS[pKey].rx += Math.round((c.upBps / 8) * dtSec);
      }
    }
  }

  MOCK_IFACE_STATS.wan.rx += Math.round((wanDown / 8) * dtSec);
  MOCK_IFACE_STATS.wan.tx += Math.round((wanUp / 8) * dtSec);
  MOCK_IFACE_STATS['br-lan'].tx += Math.round((wanDown / 8) * dtSec);
  MOCK_IFACE_STATS['br-lan'].rx += Math.round((wanUp / 8) * dtSec);
  MOCK_IFACE_STATS['phy0-ap0'].tx += Math.round((ap5Down / 8) * dtSec);
  MOCK_IFACE_STATS['phy0-ap0'].rx += Math.round((ap5Up / 8) * dtSec);
  MOCK_IFACE_STATS['phy1-ap0'].tx += Math.round((ap24Down / 8) * dtSec);
  MOCK_IFACE_STATS['phy1-ap0'].rx += Math.round((ap24Up / 8) * dtSec);
  MOCK_IFACE_STATS.wg0.rx += Math.round(((wanDown * 0.03) / 8) * dtSec);
  MOCK_IFACE_STATS.wg0.tx += Math.round(((wanUp * 0.06) / 8) * dtSec);
}

export function mockCall(object: string, method: string, params: Record<string, unknown>): unknown {
  if (object === '__list__') {
    return {
      session: {}, uci: {}, system: {}, file: {}, rc: {}, luci: {}, 'luci-rpc': {},
      'network.interface': {}, 'network.device': {}, 'network.wireless': {},
      iwinfo: {}, log: {}, 'rpc-sys': {}, 'hostapd.phy0-ap0': {}, 'hostapd.phy1-ap0': {},
      mwan3: {}, 'upanel.telemetry': {}
    };
  }

  const key = `${object}.${method}`;
  switch (key) {
    case 'session.login':
      return {
        ubus_rpc_session: 'mocksession0000000000000000000000',
        timeout: 3600,
        expires: 3600,
        data: { username: String(params.username ?? 'root') }
      };
    case 'session.access':
    case 'session.destroy':
      return {};
    case 'session.get':
      return { values: { username: 'root' } };

    case 'system.board':
      return {
        model: 'Jidu AX6000 (Model 6411)',
        board_name: 'jidu,ax6000-6411',
        hostname: MOCK_COMMITTED.system['@system[0]']?.hostname || 'Jidu-AX6000',
        system: 'Qualcomm IPQ9554 (4x Cortex-A73 @ 2.2 GHz)',
        kernel: '6.18.2',
        release: {
          distribution: 'OpenWrt',
          version: '25.12.6',
          revision: 'r29412-8a4c2f1',
          target: 'qualcommax/ipq95xx',
          description: 'OpenWrt 25.12.6 · JIDU AX6000 Snapshot'
        }
      };

    case 'system.info': {
      const now = Math.floor(Date.now() / 1000);
      const jitter = Math.sin(now / 7) * 0.08;
      return {
        localtime: now,
        uptime: now - startEpoch,
        load: [
          Math.round((0.32 + jitter) * 65536),
          Math.round((0.28 + jitter * 0.5) * 65536),
          Math.round(0.24 * 65536)
        ],
        memory: {
          total: 1073741824,
          free: 524288000,
          shared: 14680064,
          buffered: 68157440,
          available: 671088640,
          cached: 148000000
        },
        swap: { total: 0, free: 0 }
      };
    }

    case 'uci.get': {
      const cfg = String(params.config || '');
      const sec = params.section ? String(params.section) : null;
      const store = MOCK_STAGED[cfg] || {};
      if (sec) {
        return { values: structuredClone(store[sec] ?? {}) };
      }
      return { values: structuredClone(store) };
    }

    case 'uci.set': {
      const cfg = String(params.config || '');
      const sec = String(params.section || '');
      const values = (params.values as Record<string, unknown>) || {};
      if (!MOCK_STAGED[cfg]) MOCK_STAGED[cfg] = {};
      if (!MOCK_STAGED[cfg][sec]) MOCK_STAGED[cfg][sec] = { '.type': 'section' };
      for (const [k, v] of Object.entries(values)) {
        MOCK_STAGED[cfg][sec][k] = structuredClone(v);
        recordChange(cfg, ['set', sec, k, v]);
      }
      return {};
    }

    case 'uci.add': {
      const cfg = String(params.config || '');
      const type = String(params.type || 'section');
      const name = params.name ? String(params.name) : `cfg_${++seqId}`;
      const values = (params.values as Record<string, unknown>) || {};
      if (!MOCK_STAGED[cfg]) MOCK_STAGED[cfg] = {};
      MOCK_STAGED[cfg][name] = { '.type': type, ...structuredClone(values) };
      recordChange(cfg, ['add', name, type]);
      return { section: name };
    }

    case 'uci.delete': {
      const cfg = String(params.config || '');
      const sec = String(params.section || '');
      const opt = params.option ? String(params.option) : null;
      if (MOCK_STAGED[cfg]?.[sec]) {
        if (opt) {
          delete MOCK_STAGED[cfg][sec][opt];
          recordChange(cfg, ['remove', sec, opt]);
        } else {
          delete MOCK_STAGED[cfg][sec];
          recordChange(cfg, ['remove', sec]);
        }
      }
      return {};
    }

    case 'uci.changes':
      return { changes: structuredClone(MOCK_CHANGES) };

    case 'uci.revert': {
      const cfg = params.config ? String(params.config) : null;
      if (cfg) {
        MOCK_STAGED[cfg] = structuredClone(MOCK_COMMITTED[cfg] || {});
        delete MOCK_CHANGES[cfg];
      } else {
        MOCK_STAGED = structuredClone(MOCK_COMMITTED);
        MOCK_CHANGES = {};
      }
      return {};
    }

    case 'uci.commit': {
      const cfg = String(params.config || '');
      MOCK_COMMITTED[cfg] = structuredClone(MOCK_STAGED[cfg] || {});
      delete MOCK_CHANGES[cfg];
      return {};
    }

    case 'uci.apply': {
      MOCK_BACKUP_COMMITTED = structuredClone(MOCK_COMMITTED);
      for (const cfg of Object.keys(MOCK_CHANGES)) {
        MOCK_COMMITTED[cfg] = structuredClone(MOCK_STAGED[cfg] || {});
      }
      MOCK_CHANGES = {};
      return {};
    }

    case 'uci.confirm':
      MOCK_BACKUP_COMMITTED = null;
      return {};

    case 'uci.rollback': {
      if (MOCK_BACKUP_COMMITTED) {
        MOCK_COMMITTED = structuredClone(MOCK_BACKUP_COMMITTED);
        MOCK_STAGED = structuredClone(MOCK_BACKUP_COMMITTED);
        MOCK_BACKUP_COMMITTED = null;
      }
      MOCK_CHANGES = {};
      return {};
    }

    case 'network.interface.dump': {
      const ifaces = MOCK_COMMITTED.network || {};
      const out: any[] = [];
      for (const [name, sec] of Object.entries(ifaces)) {
        if (sec['.type'] !== 'interface') continue;
        const isWan = name === 'wan' || name === 'wan6';
        out.push({
          interface: name,
          up: sec.disabled !== '1',
          pending: false,
          available: true,
          autostart: sec.auto !== '0',
          proto: sec.proto || 'static',
          device: sec.device || name,
          l3_device: sec.device || name,
          uptime: 521000,
          metric: Number(sec.metric || 0),
          'ipv4-address': name === 'wan'
            ? [{ address: '203.0.113.47', mask: 24 }]
            : sec.ipaddr
              ? [{ address: sec.ipaddr, mask: 24 }]
              : [],
          'ipv6-address': name === 'wan6'
            ? [{ address: '2401:4900:1c22:88a1::47', mask: 64 }]
            : name === 'lan'
              ? [{ address: 'fd42:98ab:12cd::1', mask: 60 }]
              : [],
          'dns-server': isWan ? ['1.1.1.1', '9.9.9.9'] : [],
          route: isWan ? [{ target: '0.0.0.0', mask: 0, nexthop: '203.0.113.1', source: '0.0.0.0/0' }] : []
        });
      }
      return { interface: out };
    }

    case 'network.device.status':
      return {
        'br-lan': {
          up: true, type: 'bridge', macaddr: '94:83:c4:64:11:01', mtu: 1500, speed: '2500F',
          'bridge-members': ['lan1', 'lan2', 'lan3', 'lan4'],
          statistics: { rx_bytes: MOCK_IFACE_STATS['br-lan'].rx, tx_bytes: MOCK_IFACE_STATS['br-lan'].tx, rx_packets: 214000000, tx_packets: 298000000 }
        },
        wan: {
          up: true, type: 'Network device', macaddr: '94:83:c4:64:11:02', mtu: 1500, speed: '1000F', link: true,
          statistics: { rx_bytes: MOCK_IFACE_STATS.wan.rx, tx_bytes: MOCK_IFACE_STATS.wan.tx, rx_packets: 281000000, tx_packets: 94000000 }
        },
        lan1: { up: true, link: true, speed: '1000F', macaddr: '94:83:c4:64:11:03', statistics: { rx_bytes: MOCK_IFACE_STATS.lan1.rx, tx_bytes: MOCK_IFACE_STATS.lan1.tx } },
        lan2: { up: true, link: true, speed: '2500F', macaddr: '94:83:c4:64:11:04', statistics: { rx_bytes: MOCK_IFACE_STATS.lan2.rx, tx_bytes: MOCK_IFACE_STATS.lan2.tx } },
        lan3: { up: true, link: true, speed: '1000F', macaddr: '94:83:c4:64:11:05', statistics: { rx_bytes: MOCK_IFACE_STATS.lan3.rx, tx_bytes: MOCK_IFACE_STATS.lan3.tx } },
        lan4: { up: true, link: true, speed: '1000F', macaddr: '94:83:c4:64:11:06', statistics: { rx_bytes: MOCK_IFACE_STATS.lan4.rx, tx_bytes: MOCK_IFACE_STATS.lan4.tx } },
        'phy0-ap0': { up: true, link: true, speed: '2401M', macaddr: '94:83:c4:64:11:10', statistics: { rx_bytes: MOCK_IFACE_STATS['phy0-ap0'].rx, tx_bytes: MOCK_IFACE_STATS['phy0-ap0'].tx } },
        'phy1-ap0': { up: true, link: true, speed: '573M', macaddr: '94:83:c4:64:11:20', statistics: { rx_bytes: MOCK_IFACE_STATS['phy1-ap0'].rx, tx_bytes: MOCK_IFACE_STATS['phy1-ap0'].tx } },
        wg0: { up: true, link: true, speed: 'Tunnel', statistics: { rx_bytes: MOCK_IFACE_STATS.wg0.rx, tx_bytes: MOCK_IFACE_STATS.wg0.tx } }
      };

    case 'network.wireless.status':
      return {
        radio0: {
          up: MOCK_COMMITTED.wireless.radio0?.disabled !== '1',
          pending: false,
          config: MOCK_COMMITTED.wireless.radio0,
          interfaces: [{ section: 'default_radio0', ifname: 'phy0-ap0', config: MOCK_COMMITTED.wireless.default_radio0 }]
        },
        radio1: {
          up: MOCK_COMMITTED.wireless.radio1?.disabled !== '1',
          pending: false,
          config: MOCK_COMMITTED.wireless.radio1,
          interfaces: [
            { section: 'default_radio1', ifname: 'phy1-ap0', config: MOCK_COMMITTED.wireless.default_radio1 },
            { section: 'iot_radio1', ifname: 'phy1-ap1', config: MOCK_COMMITTED.wireless.iot_radio1 }
          ]
        }
      };

    case 'iwinfo.devices':
      return { devices: ['phy0-ap0', 'phy1-ap0', 'phy1-ap1'] };

    case 'iwinfo.info': {
      const dev = String(params.device || 'phy0-ap0');
      const is5 = dev.startsWith('phy0');
      return {
        phy: is5 ? 'phy0' : 'phy1',
        ssid: is5 ? MOCK_COMMITTED.wireless.default_radio0?.ssid : MOCK_COMMITTED.wireless.default_radio1?.ssid,
        bssid: is5 ? '94:83:C4:64:11:10' : '94:83:C4:64:11:20',
        mode: 'Master',
        channel: is5 ? Number(MOCK_COMMITTED.wireless.radio0?.channel || 36) : Number(MOCK_COMMITTED.wireless.radio1?.channel || 6),
        frequency: is5 ? 5180 : 2437,
        txpower: is5 ? 24 : 20,
        noise: is5 ? -93 : -90,
        bitrate: is5 ? 2401900 : 573500,
        country: 'IN',
        hwmodes: is5 ? ['a', 'n', 'ac', 'ax'] : ['b', 'g', 'n', 'ax'],
        htmodes: is5 ? ['HE20', 'HE40', 'HE80', 'HE160'] : ['HE20', 'HE40']
      };
    }

    case 'iwinfo.assoclist': {
      const dev = String(params.device || 'phy0-ap0');
      const wantBand = dev.startsWith('phy0') ? '5' : '2.4';
      const ssidFilter = dev === 'phy1-ap1' ? 'JIDU-IoT-2.4G' : dev === 'phy1-ap0' ? 'JIDU-AX6000-2.4G' : 'JIDU-AX6000-5G';
      return {
        results: MOCK_CLIENTS
          .filter((c) => !c.wired && c.band === wantBand && c.ssid === ssidFilter)
          .map((c) => ({
            mac: c.mac.toUpperCase(),
            signal: c.sig ?? -60,
            noise: c.noise ?? -92,
            inactive: 420,
            connected_time: c.uptimeSec,
            rx: { rate: (c.linkRx ?? 600) * 1000, mcs: 11, nss: 2, he: true },
            tx: { rate: (c.linkTx ?? 800) * 1000, mcs: 11, nss: 2, he: true, retries: Math.round(c.retriesPct * 100) }
          }))
      };
    }

    case 'iwinfo.scan': {
      const dev = String(params.device || 'phy0-ap0');
      if (dev.startsWith('phy0')) {
        return {
          results: [
            { ssid: 'JioFiber-5G-A82', bssid: '3C:F7:5D:11:22:33', channel: 36, signal: -69, encryption: { enabled: true, wpa: [2] } },
            { ssid: 'Airtel_Xstream_5G', bssid: 'D4:6E:0E:44:55:66', channel: 44, signal: -74, encryption: { enabled: true, wpa: [2, 3] } },
            { ssid: 'Neighbor-TP5G', bssid: '60:32:B1:77:88:99', channel: 149, signal: -78, encryption: { enabled: true, wpa: [2] } },
            { ssid: 'ACT_Fiber_5G', bssid: 'A0:AB:1B:22:33:44', channel: 157, signal: -82, encryption: { enabled: true, wpa: [2] } }
          ]
        };
      }
      return {
        results: [
          { ssid: 'Excitel_2.4G_91', bssid: '50:64:2B:11:44:22', channel: 1, signal: -58, encryption: { enabled: true, wpa: [2] } },
          { ssid: 'JioFiber-2.4G', bssid: '3C:F7:5D:11:22:32', channel: 1, signal: -63, encryption: { enabled: true, wpa: [2] } },
          { ssid: 'HomeGuest-2G', bssid: 'B0:4E:26:55:66:11', channel: 11, signal: -67, encryption: { enabled: true, wpa: [2] } },
          { ssid: 'DIRECT-roku-TV', bssid: 'FA:8F:CA:12:99:01', channel: 6, signal: -79, encryption: { enabled: true, wpa: [2] } }
        ]
      };
    }

    case 'luci-rpc.getDHCPLeases':
      return {
        dhcp_leases: MOCK_CLIENTS.map((c) => ({
          hostname: c.customName || c.host,
          ipaddr: c.ip,
          macaddr: c.mac.toUpperCase(),
          expires: 38400
        })),
        dhcp6_leases: [
          { hostname: 'RYZEN-Workstation', ip6addrs: ['fd42:98ab:12cd::217'], duid: '000100012c9f...', expires: 38400 },
          { hostname: 'MacBook-Pro-M3', ip6addrs: ['fd42:98ab:12cd::105'], duid: '000100012a1b...', expires: 34200 }
        ]
      };

    case 'luci.getLEDs':
      return {
        'blue:status': { active_trigger: 'netdev', triggers: ['none', 'timer', 'heartbeat', 'default-on', 'netdev', 'phy0rx', 'phy0tx', 'phy0tpt'] },
        'green:wan': { active_trigger: 'netdev', triggers: ['none', 'timer', 'heartbeat', 'default-on', 'netdev'] },
        'white:wlan5g': { active_trigger: 'phy0tpt', triggers: ['none', 'timer', 'default-on', 'phy0rx', 'phy0tx', 'phy0assoc', 'phy0tpt'] },
        'amber:system': { active_trigger: 'none', triggers: ['none', 'timer', 'heartbeat', 'default-on'] }
      };

    case 'rc.list':
      return MOCK_SERVICES;

    case 'rc.init': {
      const name = String(params.name || '');
      const action = String(params.action || '');
      if (MOCK_SERVICES[name]) {
        if (action === 'start' || action === 'restart') MOCK_SERVICES[name].running = true;
        if (action === 'stop') MOCK_SERVICES[name].running = false;
        if (action === 'enable') MOCK_SERVICES[name].enabled = true;
        if (action === 'disable') MOCK_SERVICES[name].enabled = false;
      }
      return { ok: true };
    }

    case 'log.read':
      return {
        log: [
          { time: Math.floor(Date.now() / 1000) - 420, priority: 6, facility: 3, msg: 'daemon.info dnsmasq-dhcp[2140]: DHCPACK(br-lan.1) 192.168.2.124 96:bf:af:10:01:24 Galaxy-S23' },
          { time: Math.floor(Date.now() / 1000) - 310, priority: 6, facility: 3, msg: 'daemon.notice hostapd: phy0-ap0: AP-STA-CONNECTED 62:be:31:10:03:05 (802.11r FT)' },
          { time: Math.floor(Date.now() / 1000) - 205, priority: 6, facility: 3, msg: 'daemon.info AdGuardHome[3412]: Blocked tracker.doubleclick.net -> 0.0.0.0 (1.2ms)' },
          { time: Math.floor(Date.now() / 1000) - 115, priority: 5, facility: 0, msg: 'kern.info ath11k c000000.wifi: peer 96:bf:af:10:01:24 HE160 2x2 link ready' },
          { time: Math.floor(Date.now() / 1000) - 48, priority: 6, facility: 3, msg: 'daemon.info sqm[4190]: CAKE qdisc active on wan (285000/285000 kbit/s)' },
          { time: Math.floor(Date.now() / 1000) - 12, priority: 6, facility: 3, msg: 'daemon.info wireguard: wg0 peer xK9sL2mP... handshake complete (18 ms)' }
        ]
      };

    case 'file.stat': {
      const path = String(params.path || '');
      return { path, type: 'file', size: (MOCK_FILES[path] || '').length || 1024 };
    }

    case 'file.read': {
      const path = String(params.path || '');
      return { data: MOCK_FILES[path] ?? '' };
    }

    case 'file.write': {
      const path = String(params.path || '');
      MOCK_FILES[path] = String(params.data ?? '');
      return {};
    }

    case 'file.exec': {
      const cmd = String(params.command || '');
      const args = Array.isArray(params.params) ? params.params.map(String) : [];
      if (cmd.includes('ping')) {
        const target = args[args.length - 1] || '1.1.1.1';
        return {
          code: 0,
          stdout: `PING ${target} (${target}): 56 data bytes\n64 bytes from ${target}: seq=0 ttl=57 time=7.42 ms\n64 bytes from ${target}: seq=1 ttl=57 time=7.18 ms\n64 bytes from ${target}: seq=2 ttl=57 time=7.65 ms\n64 bytes from ${target}: seq=3 ttl=57 time=7.21 ms\n\n--- ${target} ping statistics ---\n4 packets transmitted, 4 packets received, 0% packet loss\nround-trip min/avg/max = 7.18/7.36/7.65 ms\n`
        };
      }
      if (cmd.includes('traceroute')) {
        const target = args[args.length - 1] || '1.1.1.1';
        return {
          code: 0,
          stdout: `traceroute to ${target}, 30 hops max, 46 byte packets\n 1  192.168.1.1 (ONT)  0.81 ms  0.74 ms  0.72 ms\n 2  10.142.0.1 (excitel-bras.del.in)  3.12 ms  2.98 ms  3.04 ms\n 3  103.214.60.4 (AS132215-core)  5.44 ms  5.21 ms  5.38 ms\n 4  one.one.one.one (${target})  7.41 ms  7.22 ms  7.36 ms\n`
        };
      }
      if (cmd.includes('nslookup')) {
        const target = args[0] || 'github.com';
        return {
          code: 0,
          stdout: `Server:\t\t127.0.0.1\nAddress:\t127.0.0.1#53\n\nNon-authoritative answer:\nName:\t${target}\nAddress: 20.207.73.82\n`
        };
      }
      if (cmd.includes('dmesg')) {
        return {
          code: 0,
          stdout: `[    0.000000] Booting Linux on physical CPU 0x0000000000 [0x412fd050]\n[    0.000000] Machine model: Jidu AX6000 (Model 6411)\n[    1.842100] qcom-ipq9574-pinctrl: initialized\n[    3.120411] ath11k c000000.wifi: ipq9574 hw1.0\n[    4.492018] nss-dp 3a001400.dp2 lan2: Link is Up - 2.5Gbps/Full - flow control rx/tx\n[    4.812033] br-lan: port 2(lan2) entered forwarding state\n`
        };
      }
      if (cmd.includes('wg')) {
        return { code: 0, stdout: 'wg0\tpriv\tpub\t51820\toff\n' };
      }
      return { code: 0, stdout: 'OK\n' };
    }

    case 'hostapd.phy0-ap0.del_client':
    case 'hostapd.phy1-ap0.del_client':
      return { ok: true };

    case 'network.reload':
    case 'network.restart':
    case 'system.reboot':
    case 'luci.setPassword':
    case 'rpc-sys.upgrade_test':
      return { ok: true, code: 0 };

    default:
      return {};
  }
}
