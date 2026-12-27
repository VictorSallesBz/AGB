import { describe, expect, it, vi } from "vitest"

vi.mock("electron-log", () => ({ default: { log: vi.fn(), error: vi.fn(), warn: vi.fn() } }))
vi.mock("electron", () => ({ app: { getPath: () => "" } }))

const { buildUninstallCommand, buildUninstallScript, parseCommandLine, readUninstallResult } =
  await import("@main/uninstall")

const GUID = "{12345678-ABCD-1234-ABCD-1234567890AB}"
const unknown = () => "unknown" as const

describe("parseCommandLine", () => {
  it.each([
    ['"C:\\Program Files\\App\\un.exe" /x /y', "C:\\Program Files\\App\\un.exe", "/x /y"],
    ["C:\\Program Files\\App\\un.exe /x", "C:\\Program Files\\App\\un.exe", "/x"],
    ["C:\\Program Files\\App\\un.exe", "C:\\Program Files\\App\\un.exe", ""],
    ["MsiExec.exe /I{1}", "MsiExec.exe", "/I{1}"],
  ])("%s", (raw, file, args) => expect(parseCommandLine(raw)).toEqual({ file, args }))

  it("rejects an empty command", () => expect(parseCommandLine("  ")).toBeNull())
})

describe("buildUninstallCommand", () => {
  it("removes MSI products even when the registry holds the change command", () => {
    expect(buildUninstallCommand(`MsiExec.exe /I${GUID}`, "", unknown)).toEqual({
      file: "msiexec.exe",
      args: `/X${GUID} /quiet /norestart`,
      silent: true,
    })
  })

  it("refuses an MSI entry without a product code", () => {
    expect(buildUninstallCommand("MsiExec.exe /I", "", unknown)).toBeNull()
  })

  it("prefers the quiet command as it is", () => {
    expect(buildUninstallCommand('"C:\\a\\un.exe"', '"C:\\a\\un.exe" --silent', unknown)).toEqual({
      file: "C:\\a\\un.exe",
      args: "--silent",
      silent: true,
    })
  })

  it("adds silent switches only to known installers", () => {
    expect(buildUninstallCommand('"C:\\a\\unins000.exe"', "", unknown)?.args).toContain(
      "/VERYSILENT",
    )
    expect(buildUninstallCommand('"C:\\a\\un.exe" /all', "", () => "nsis")?.args).toBe("/all /S")
    expect(buildUninstallCommand('"C:\\a\\un.exe" /all', "", unknown)).toEqual({
      file: "C:\\a\\un.exe",
      args: "/all",
      silent: false,
    })
  })
})

describe("buildUninstallScript", () => {
  it("cannot be broken by quotes in names", () => {
    const command = { file: "C:\\Bob's App\\un.exe", args: "/x '; calc; '", silent: false }
    const script = buildUninstallScript(command, "HKLM:\\SOFTWARE\\It's")
    expect(script).toContain("'C:\\Bob''s App\\un.exe'")
    expect(script).toContain("'/x ''; calc; '''")
    expect(script).toContain("'HKLM:\\SOFTWARE\\It''s'")
  })
})

describe("readUninstallResult", () => {
  it.each([
    ['{"exitCode":0,"removed":true}', "removed"],
    ['{"exitCode":3010,"removed":false}', "restart"],
    ['{"exitCode":0,"removed":false}', "not-removed"],
    ["garbage", "not-removed"],
  ])("%s", (output, status) => expect(readUninstallResult(output).status).toBe(status))
})
