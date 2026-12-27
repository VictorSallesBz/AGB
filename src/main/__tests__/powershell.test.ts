import os from "os"
import { describe, expect, it, vi } from "vitest"

vi.mock("electron-log", () => ({ default: { log: vi.fn(), error: vi.fn(), warn: vi.fn() } }))
vi.mock("electron", () => ({ app: { getPath: () => `${os.tmpdir()}\\agb test` } }))

const { executePowerShell, psQuote, sanitizeScriptName } = await import("@main/powershell")

describe("sanitizeScriptName", () => {
  it("removes what cannot be in a file name", () => {
    expect(sanitizeScriptName("Uninstall-Foo: Bar/Baz*?")).toBe("Uninstall-Foo_Bar_Baz_")
    expect(sanitizeScriptName("..\\..\\evil")).toBe("evil")
    expect(sanitizeScriptName("微信")).toBe("script")
    expect(sanitizeScriptName("x".repeat(200))).toHaveLength(60)
  })
})

describe("executePowerShell", () => {
  it("passes any text through psQuote unchanged", async () => {
    const text = `O'Brien “x” ’quoted’ $env:PATH $(Get-Date) \`n çãé`
    const result = await executePowerShell({
      script: `Write-Output ${psQuote(text)}`,
      strict: true,
    })
    expect(result).toEqual({ success: true, output: `${text}\r\n` })
  })

  it("reports cmdlet errors only in strict mode", async () => {
    const script = "Get-Item 'C:\\does-not-exist-agb'; Write-Output 'after'"
    expect((await executePowerShell({ script })).success).toBe(true)
    const strict = await executePowerShell({ script, strict: true })
    expect(strict.success).toBe(false)
    expect(strict.error).toContain("does-not-exist-agb")
    expect(strict.output).toContain("after")
  })

  it("ignores errors the script itself silenced", async () => {
    const script = "Get-Item 'C:\\does-not-exist-agb' -ErrorAction SilentlyContinue; 'ok'"
    expect((await executePowerShell({ script, strict: true })).success).toBe(true)
  })
})
