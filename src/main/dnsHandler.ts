import { ipcMain, IpcMainInvokeEvent } from "electron"
import { execFile } from "child_process"
import { isIPv4 } from "net"
import log from "electron-log"
import { executePowerShell } from "@main/powershell"

console.log = log.log
console.error = log.error
console.warn = log.warn

export interface DNSConfig {
  name: string
  ipv4: string[]
  ipv6: string[]
}

export const DNS_CONFIGS: Record<string, DNSConfig> = {
  cloudflare: {
    name: "Cloudflare",
    ipv4: ["1.1.1.1", "1.0.0.1"],
    ipv6: ["2606:4700:4700::1111", "2606:4700:4700::1001"],
  },
  google: {
    name: "Google",
    ipv4: ["8.8.8.8", "8.8.4.4"],
    ipv6: ["2001:4860:4860::8888", "2001:4860:4860::8844"],
  },
  gcore: {
    name: "G-Core Gaming",
    ipv4: ["95.85.95.85", "2.56.220.2"],
    ipv6: ["2a03:90c0:999d::1", "2a03:90c0:9992::1"],
  },
  controld: {
    name: "Control D Anycast",
    ipv4: ["76.76.2.0", "76.76.10.0"],
    ipv6: ["2606:1a40::", "2606:1a40:1::"],
  },
  opendns: {
    name: "OpenDNS",
    ipv4: ["208.67.222.222", "208.67.220.220"],
    ipv6: ["2620:119:35::35", "2620:119:53::53"],
  },
  quad9: {
    name: "Quad9",
    ipv4: ["9.9.9.9", "149.112.112.112"],
    ipv6: ["2620:fe::fe", "2620:fe::9"],
  },
  adguard: {
    name: "AdGuard DNS",
    ipv4: ["94.140.14.14", "94.140.15.15"],
    ipv6: ["2a10:50c0::ad1:ff", "2a10:50c0::ad2:ff"],
  },
  automatic: { name: "Automatic (DHCP)", ipv4: [], ipv6: [] },
}

export type PingStatus = "success" | "timeout" | "error"

interface PingResult {
  name: string
  server: string
  latency: number | null
  status: PingStatus
}

/** Hosts and addresses only: a value starting with "-" or "/" would be read by ping as an option. */
export function sanitizeHost(target: unknown): string {
  const host = typeof target === "string" ? target.trim() : ""
  return host.length <= 253 && /^[a-z0-9][a-z0-9.:_-]*$/i.test(host) ? host : ""
}

/**
 * Independent of the Windows language: only a real answer carries "TTL=" (IPv4) or a time without
 * packet loss (IPv6). A router answering "unreachable" has neither.
 */
export function parsePingOutput(output: string): { latency: number | null; status: PingStatus } {
  const reply = output
    .split(/\r?\n/)
    .find((line) => /TTL=\d+/i.test(line) || /^\S.*:\s.*[=<]\s*\d+\s*ms\s*$/i.test(line))
  const time = reply?.match(/([=<])\s*(\d+)\s*ms/i)
  if (!time) return { latency: null, status: "timeout" }
  return { latency: Math.max(1, parseInt(time[2], 10)), status: "success" }
}

export function pingHost(target: string): Promise<{ latency: number | null; status: PingStatus }> {
  const host = sanitizeHost(target)
  if (!host) return Promise.resolve({ latency: null, status: "error" })
  return new Promise((resolve) => {
    execFile(
      "ping.exe",
      ["-n", "1", "-w", "2000", host],
      { windowsHide: true },
      (error, stdout) => {
        if (error && !stdout) resolve({ latency: null, status: "error" })
        else resolve(parsePingOutput(stdout))
      },
    )
  })
}

/**
 * Only the adapters that carry the internet connection: changing a VPN's DNS breaks its name
 * resolution. A Hyper-V virtual switch counts because it takes over the physical adapter's address.
 */
const FIND_ADAPTERS = `
$connected = @(Get-NetAdapter | Where-Object {
  $_.Status -eq 'Up' -and ($_.HardwareInterface -or $_.InterfaceDescription -like 'Hyper-V Virtual Ethernet*')
})
$routes = @(Get-NetRoute -DestinationPrefix '0.0.0.0/0', '::/0' -ErrorAction SilentlyContinue)
$adapters = @($connected | Where-Object { $routes.ifIndex -contains $_.ifIndex })
if ($adapters.Count -eq 0) { $adapters = @($connected | Where-Object HardwareInterface) }
`

const psList = (values: string[]): string => `@(${values.map((value) => `'${value}'`).join(", ")})`

export function buildApplyScript(config: Pick<DNSConfig, "ipv4" | "ipv6">): string {
  return `
$ErrorActionPreference = 'Stop'
${FIND_ADAPTERS}
if ($adapters.Count -eq 0) { throw 'No active network adapter found.' }
$ipv4 = ${psList(config.ipv4)}
$ipv6 = ${psList(config.ipv6)}
foreach ($adapter in $adapters) {
  # Always starts from automatic, so no address of the previous provider is left behind.
  Set-DnsClientServerAddress -InterfaceIndex $adapter.ifIndex -ResetServerAddresses
  $hasIpv6 = $routes | Where-Object { $_.ifIndex -eq $adapter.ifIndex -and $_.DestinationPrefix -eq '::/0' }
  $servers = @($ipv4)
  # Without this, a network with IPv6 keeps asking the router's DNS first.
  if ($hasIpv6) { $servers += $ipv6 }
  if ($servers.Count -gt 0) {
    Set-DnsClientServerAddress -InterfaceIndex $adapter.ifIndex -ServerAddresses $servers
  }
  $adapter.Name
}
Clear-DnsClientCache
`
}

async function applyDNS(
  props: any,
): Promise<{ success: boolean; adapters?: string[]; error?: string }> {
  const type = String(props?.dnsType ?? "").toLowerCase()
  let config: Pick<DNSConfig, "ipv4" | "ipv6">
  if (type === "custom") {
    const servers = [props.primaryDNS, props.secondaryDNS]
      .map((ip) => String(ip ?? "").trim())
      .filter(Boolean)
    if (servers.length === 0 || !servers.every((ip) => isIPv4(ip))) {
      return { success: false, error: "Invalid DNS server address" }
    }
    config = { ipv4: servers, ipv6: [] }
  } else if (Object.hasOwn(DNS_CONFIGS, type)) {
    config = DNS_CONFIGS[type]
  } else {
    return { success: false, error: "Unknown DNS provider" }
  }

  const result = await executePowerShell({
    script: buildApplyScript(config),
    name: "apply-dns",
    strict: true,
  })
  if (!result.success) return { success: false, error: result.error }
  return { success: true, adapters: (result.output ?? "").split(/\r?\n/).filter(Boolean) }
}

async function getCurrentDNS(): Promise<{ success: boolean; data?: any[]; error?: string }> {
  const result = await executePowerShell({
    script: `
$rows = @(Get-DnsClientServerAddress | Where-Object { $_.ServerAddresses.Count -gt 0 } | ForEach-Object {
  $adapter = Get-NetAdapter -InterfaceIndex $_.InterfaceIndex -ErrorAction SilentlyContinue
  $servers = @($_.ServerAddresses | Where-Object { $_ -notmatch '^fec0' })
  if ($adapter -and $servers) { @{ adapter = $adapter.Name; servers = ($servers -join ', ') } }
})
ConvertTo-Json -InputObject $rows -Compress
`,
    name: "get-dns",
  })
  try {
    return { success: true, data: [JSON.parse((result.output ?? "").trim())].flat() }
  } catch {
    return { success: false, error: result.error ?? "Could not read the DNS settings" }
  }
}

/** The DNS handed out by the router, which is not the one in use when another was configured. */
async function getAutomaticDNS(): Promise<string> {
  const result = await executePowerShell({
    script: `
${FIND_ADAPTERS}
foreach ($adapter in $adapters) {
  $key = "HKLM:\\SYSTEM\\CurrentControlSet\\Services\\Tcpip\\Parameters\\Interfaces\\$($adapter.InterfaceGuid)"
  $dhcp = (Get-ItemProperty -Path $key -ErrorAction SilentlyContinue).DhcpNameServer
  if ($dhcp) { ($dhcp -split '[ ,]')[0]; return }
}
($routes | Where-Object { $_.DestinationPrefix -eq '0.0.0.0/0' } | Select-Object -First 1).NextHop
`,
    name: "get-automatic-dns",
  })
  const candidate = (result.output ?? "").trim().split(/\r?\n/)[0]?.trim() ?? ""
  return isIPv4(candidate) ? candidate : ""
}

async function pingAll(): Promise<{ success: boolean; data: PingResult[] }> {
  const servers = Object.values(DNS_CONFIGS)
    .filter(({ ipv4 }) => ipv4.length > 0)
    .map(({ name, ipv4 }) => ({ name, server: ipv4[0] }))
  const automatic = await getAutomaticDNS().catch(() => "")
  if (automatic) servers.push({ name: DNS_CONFIGS.automatic.name, server: automatic })
  const data = await Promise.all(
    servers.map(async (dns) => ({ ...dns, ...(await pingHost(dns.server)) })),
  )
  return { success: true, data }
}

export const setupDNSHandlers = (): void => {
  ipcMain.handle("dns:get-current", getCurrentDNS)
  ipcMain.handle("dns:apply", (_event: IpcMainInvokeEvent, props: unknown) => applyDNS(props))
  ipcMain.handle("dns:ping-all", pingAll)
  ipcMain.handle("dns:ping-ip", async (_event: IpcMainInvokeEvent, target: unknown) => {
    const host = sanitizeHost(target)
    if (!host) return { success: false, error: "Invalid address" }
    return { success: true, data: { name: host, server: host, ...(await pingHost(host)) } }
  })
  ipcMain.handle("dns:flush-cache", async () => {
    const { success, error } = await executePowerShell({
      script: "Clear-DnsClientCache",
      name: "flush-dns",
      strict: true,
    })
    return { success, error }
  })
  console.log("[AGB main/dnsHandler.ts]: DNS handlers setup complete")
}
