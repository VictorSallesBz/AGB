import { isIPv4, isIPv6 } from "net"
import { describe, expect, it, vi } from "vitest"

vi.mock("electron-log", () => ({ default: { log: vi.fn(), error: vi.fn(), warn: vi.fn() } }))
vi.mock("electron", () => ({ app: { getPath: vi.fn(() => "") }, ipcMain: { handle: vi.fn() } }))

const { buildApplyScript, DNS_CONFIGS, parsePingOutput, sanitizeHost } =
  await import("@main/dnsHandler")

describe("parsePingOutput", () => {
  it.each([
    ["Portuguese", "Resposta de 1.1.1.1: bytes=32 tempo=6ms TTL=57", 6],
    ["English", "Reply from 8.8.8.8: bytes=32 time=12ms TTL=116", 12],
    ["German", "Antwort von 8.8.8.8: Bytes=32 Zeit=9ms TTL=116", 9],
    ["below 1 ms", "Resposta de 127.0.0.1: bytes=32 tempo<1ms TTL=128", 1],
    ["IPv6 (no TTL)", "Reply from 2606:4700:4700::1111: time=7ms", 7],
  ])("reads the time: %s", (_name, output, latency) => {
    expect(parsePingOutput(`\r\nPinging\r\n${output}\r\n`)).toEqual({ latency, status: "success" })
  })

  it.each([
    ["timeout", "Esgotado o tempo limite do pedido."],
    ["unreachable reported by the router", "Resposta de 192.168.0.1: Host de destino inacessível."],
    [
      "statistics without an answer",
      "    Pacotes: Enviados = 1, Recebidos = 0, Perdidos = 1 (100% de perda),",
    ],
    ["empty output", ""],
  ])("does not report success: %s", (_name, output) => {
    expect(parsePingOutput(output)).toEqual({ latency: null, status: "timeout" })
  })
})

describe("sanitizeHost", () => {
  it("accepts addresses and names", () => {
    expect(sanitizeHost(" 1.1.1.1 ")).toBe("1.1.1.1")
    expect(sanitizeHost("2606:4700:4700::1111")).toBe("2606:4700:4700::1111")
    expect(sanitizeHost("my-host.example.com")).toBe("my-host.example.com")
  })

  it.each(["-t", "/t", "a b", "a&calc", "$(x)", "", undefined, {}])("rejects %s", (value) => {
    expect(sanitizeHost(value)).toBe("")
  })
})

describe("DNS configuration", () => {
  it("has only valid addresses", () => {
    for (const { ipv4, ipv6 } of Object.values(DNS_CONFIGS)) {
      expect(ipv4.every(isIPv4)).toBe(true)
      expect(ipv6.every(isIPv6)).toBe(true)
    }
  })

  it("resets before setting, so nothing of the previous provider remains", () => {
    const script = buildApplyScript(DNS_CONFIGS.cloudflare)
    const reset = script.indexOf("-ResetServerAddresses")
    expect(reset).toBeGreaterThan(-1)
    expect(reset).toBeLessThan(script.indexOf("-ServerAddresses $servers"))
    expect(script).toContain("$ipv4 = @('1.1.1.1', '1.0.0.1')")
  })

  it("only resets in automatic mode", () => {
    expect(buildApplyScript(DNS_CONFIGS.automatic)).toContain("$ipv4 = @()")
  })
})
