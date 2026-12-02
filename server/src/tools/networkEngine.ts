export function getNetworkingWorkspace(filterAction = 'ALL', search = '') {
  const topologyNodes = [
    { id: 'n-ep', label: 'Finance Workstation', ip: '10.18.94.42/24', subnet: 'Corp-VLAN-18', layer: 'L7/L4 Endpoint', status: 'COMPROMISED', detail: 'WKSTN-FIN-0942 running suspicious PowerShell, DNS tunneling & SMB port 445 sweep.' },
    { id: 'n-proxy', label: 'Netskope SWG / Proxy', ip: '10.18.0.80', subnet: 'DMZ-Inspection', layer: 'L7 TLS Proxy', status: 'ELEVATED', detail: 'Inspects HTTPS/TLS 1.3 egress, enforces SWG domain reputation & DLP uploads.' },
    { id: 'n-fw', label: 'Perimeter Firewall & NAT', ip: '198.51.100.1', subnet: 'Edge-Egress', layer: 'L3/L4 Stateful FW + NAT', status: 'ACTIVE', detail: 'Performs SNAT for 10.0.0.0/8, enforces ingress/egress ACLs, logs TCP/UDP flows.' },
    { id: 'n-vpc', label: 'AWS Prod VPC Gateway', ip: '10.42.0.0/16', subnet: 'us-east-1 Public/Private', layer: 'L3 Routing + SG + NACL', status: 'ELEVATED', detail: 'Hosts ec2-prod-payment-gateway-04 (10.42.18.204) & prod-bastion-01 (10.42.18.10).' },
    { id: 'n-ext', label: 'External Threat C2 / Tor', ip: '185.220.101.47', subnet: 'AS205100 External', layer: 'External Internet', status: 'MALICIOUS', detail: 'Active reverse-shell C2 on TCP/4444, HTTPS beacon cdn-update-sync.xyz & AWS API abuse.' },
  ];

  const osiReference = [
    { layer: 'L7 Application', protocols: 'HTTP/HTTPS, DNS, SSH, SMB, DHCP', socArtifacts: 'HTTP User-Agent, DNS TXT tunneling, SSH auth logs, SMB shares' },
    { layer: 'L6 Presentation', protocols: 'TLS 1.3 / TLS 1.1, X.509 Certs, Encoding', socArtifacts: 'JA3/JA4 TLS fingerprints, weak TLS 1.1 downgrade, Base64 payloads' },
    { layer: 'L5 Session', protocols: 'VPN Tunnels, RPC, Auth Sessions', socArtifacts: 'Okta/VPN impossible travel, STS session tokens' },
    { layer: 'L4 Transport', protocols: 'TCP (SYN/SYN-ACK/ACK/RST), UDP', socArtifacts: 'Port scans (SYN floods), reverse shells on TCP/4444, SMB TCP/445' },
    { layer: 'L3 Network', protocols: 'IPv4/IPv6, ICMP, BGP Routing, NAT', socArtifacts: 'Source/Dest IP ASN reputation, VPC Flow Logs, Firewall ACLs' },
    { layer: 'L2 Data Link', protocols: 'Ethernet, ARP, VLAN 802.1Q', socArtifacts: 'ARP spoofing, MAC-to-IP DHCP lease correlation' },
  ];

  const allFirewallLogs = [
    { id: 'fw-1', time: '08:14:12Z', srcIp: '10.42.18.10', dstIp: '185.220.101.47', proto: 'TCP', dstPort: 4444, action: 'ALLOW', bytesOut: 842100, rule: 'OUTBOUND-ANY-LEGACY', verdict: 'CRITICAL_C2_SHELL' },
    { id: 'fw-2', time: '08:15:40Z', srcIp: '10.18.94.42', dstIp: '10.18.0.12', proto: 'TCP', dstPort: 445, action: 'ALLOW', bytesOut: 124900, rule: 'CORP-INTERNAL-SMB', verdict: 'LATERAL_MOVEMENT' },
    { id: 'fw-3', time: '08:15:41Z', srcIp: '10.18.94.42', dstIp: '10.18.0.19', proto: 'TCP', dstPort: 445, action: 'DENY', bytesOut: 64, rule: 'DENY-CROSS-VLAN-SMB', verdict: 'LATERAL_MOVEMENT' },
    { id: 'fw-4', time: '08:16:05Z', srcIp: '10.42.18.204', dstIp: '66.203.125.15', proto: 'TCP', dstPort: 443, action: 'ALLOW', bytesOut: 5153960755, rule: 'ALLOW-HTTPS-EGRESS', verdict: 'DATA_EXFILTRATION' },
    { id: 'fw-5', time: '08:17:22Z', srcIp: '103.149.86.21', dstIp: '198.51.100.44', proto: 'TCP', dstPort: 22, action: 'ALLOW', bytesOut: 49200, rule: 'SG-OPEN-SSH-0.0.0.0', verdict: 'SSH_BRUTEFORCE' },
    { id: 'fw-6', time: '08:18:10Z', srcIp: '10.42.2.15', dstIp: '10.42.18.204', proto: 'TCP', dstPort: 8443, action: 'ALLOW', bytesOut: 12000, rule: 'AUTHORIZED-RAPID7-SCAN', verdict: 'BENIGN_SCANNER' },
    { id: 'fw-7', time: '08:19:02Z', srcIp: '45.134.26.191', dstIp: '198.51.100.10', proto: 'UDP', dstPort: 1194, action: 'DENY', bytesOut: 128, rule: 'GEO-BLOCK-VPN-EDGE', verdict: 'BLOCKED_PROBE' },
  ];

  const dnsQueries = [
    { id: 'dns-1', time: '08:13:02Z', clientIp: '10.18.94.42', qtype: 'A', query: 'cdn-update-sync.xyz', response: '185.220.101.47', entropy: 3.1, verdict: 'MALICIOUS_C2_DOMAIN' },
    { id: 'dns-2', time: '08:14:18Z', clientIp: '10.18.94.42', qtype: 'TXT', query: '4d6572696469616e4c656467657232303236.exfil-dns.biz', response: 'ACK-CHUNK-014', entropy: 4.86, verdict: 'DNS_TUNNELING' },
    { id: 'dns-3', time: '08:14:21Z', clientIp: '10.18.94.42', qtype: 'TXT', query: '5049495f53534e5f4558504f52545f393932.exfil-dns.biz', response: 'ACK-CHUNK-015', entropy: 4.91, verdict: 'DNS_TUNNELING' },
    { id: 'dns-4', time: '08:16:00Z', clientIp: '10.42.18.204', qtype: 'A', query: 'gfs270n112.userstorage.mega.co.nz', response: '66.203.125.15', entropy: 3.4, verdict: 'UNSANCTIONED_CLOUD' },
    { id: 'dns-5', time: '08:17:44Z', clientIp: '10.22.14.88', qtype: 'A', query: 'api.github.com', response: '140.82.113.6', entropy: 2.2, verdict: 'BENIGN' },
  ];

  const tcpConnections = [
    { id: 'tcp-1', src: '10.42.18.10:51822', dst: '185.220.101.47:4444', state: 'ESTABLISHED', handshake: 'SYN -> SYN-ACK -> ACK (Persistent Shell)', tls: 'NONE (Cleartext)', durationSec: 1140, risk: 'CRITICAL' },
    { id: 'tcp-2', src: '10.18.94.42:49210', dst: '185.220.101.47:443', state: 'ESTABLISHED', handshake: 'SYN -> SYN-ACK -> ACK -> TLSv1.3 (Beacon 60s)', tls: 'TLS 1.3 (Self-Signed)', durationSec: 920, risk: 'CRITICAL' },
    { id: 'tcp-3', src: '10.18.94.42:50104', dst: '10.18.0.12:445', state: 'SYN_SENT (Sweep x25)', handshake: 'SYN -> RST/ACK Lateral Scan', tls: 'SMB v3', durationSec: 18, risk: 'HIGH' },
    { id: 'tcp-4', src: '172.64.118.42:33410', dst: '198.51.100.44:443', state: 'TIME_WAIT', handshake: 'TLSv1.1 Negotiated (Weak Cipher)', tls: 'TLS 1.1 (DEPRECATED)', durationSec: 4, risk: 'MEDIUM' },
  ];

  let firewallLogs = allFirewallLogs;
  if (filterAction !== 'ALL') firewallLogs = firewallLogs.filter((f) => f.action === filterAction);
  if (search) {
    const q = search.toLowerCase();
    firewallLogs = firewallLogs.filter((f) => JSON.stringify(f).toLowerCase().includes(q));
  }

  return { topologyNodes, osiReference, firewallLogs, dnsQueries, tcpConnections };
}
