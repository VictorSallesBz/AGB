import { execFileSync } from "child_process"
import fs from "fs"
import os from "os"
import path from "path"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"

vi.mock("@main/powershell", () => ({ executePowerShell: vi.fn() }))

import { buildRunnerScript, parseRunnerOutput, type TweakScript } from "@main/tweakRunner"
import { planRestore, recordApply } from "@main/tweakSnapshots"

describe("parseRunnerOutput", () => {
  it("rejects output without a complete result", () => {
    expect(parseRunnerOutput(undefined)).toBeNull()
    expect(parseRunnerOutput("noise")).toBeNull()
    expect(parseRunnerOutput("__AGB_RUN_START__{oops__AGB_RUN_END__")).toBeNull()
  })

  it("normalises what Windows PowerShell does with single-item arrays", () => {
    const runs = parseRunnerOutput(
      'x__AGB_RUN_START__{"t":{"errors":"one","captured":{"path":"p","name":"n"}}}__AGB_RUN_END__',
    )
    expect(runs?.t.errors).toEqual(["one"])
    expect(runs?.t.captured).toHaveLength(1)
  })
})

// Runs the real generated script against a throwaway key of the current user.
describe.runIf(process.platform === "win32")("runner in Windows PowerShell", () => {
  const key = `HKCU:\\Software\\AGBRunnerTest${process.pid}`
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "agb runner "))

  const powershell = (args: string[]): string =>
    execFileSync("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", ...args], {
      encoding: "utf8",
    })
  const run = (scripts: TweakScript[]) => {
    const file = path.join(dir, "run.ps1")
    fs.writeFileSync(file, "\ufeff" + buildRunnerScript(scripts), "utf8")
    const runs = parseRunnerOutput(powershell(["-File", file]))
    if (!runs) throw new Error("no result")
    return runs
  }
  // Escaped, because the console encoding can change while other tests run.
  const read = (): string =>
    decodeURIComponent(
      powershell([
        "-Command",
        `
    $i = Get-Item '${key}'
    ($i.GetValueNames() | Sort-Object | ForEach-Object { "$_=$($i.GetValueKind($_)):$(@($i.GetValue($_, $null, 'DoNotExpandEnvironmentNames')) -join ',')" } | ForEach-Object { [uri]::EscapeDataString($_) }) -join ';'`,
      ]).trim(),
    )

  beforeAll(() => {
    powershell([
      "-Command",
      `
      New-Item '${key}' -Force | Out-Null
      New-ItemProperty '${key}' -Name Big -PropertyType DWord -Value ([int]0x80000002) | Out-Null
      New-ItemProperty '${key}' -Name Text -PropertyType ExpandString -Value '%TEMP%\\é' | Out-Null
      New-ItemProperty '${key}' -Name Bytes -PropertyType Binary -Value ([byte[]](1,2,3)) | Out-Null
      New-ItemProperty '${key}' -Name Many -PropertyType MultiString -Value @('a','b') | Out-Null
      New-ItemProperty '${key}' -Name Mine -PropertyType DWord -Value 5 | Out-Null`,
    ])
  }, 30_000)

  afterAll(() => {
    powershell(["-Command", `Remove-Item '${key}' -Recurse -Force`])
    fs.rmSync(dir, { recursive: true, force: true })
  }, 30_000)

  it("captures values on apply and gives exactly them back on undo", () => {
    const original = read()
    const apply = `
      Set-ItemProperty -Path '${key}' -Name 'Big' -Value ([int]0x80000001) -Type DWord
      Set-ItemProperty -Path '${key}' -Name 'Text' -Value 'x' -Type String
      Set-ItemProperty -Path (Get-Item '${key}').PSPath -Name 'Bytes' -Value ([byte[]](9)) -Type Binary
      Remove-ItemProperty -Path '${key}' -Name 'Many'
      New-ItemProperty -Path '${key}' -Name 'New' -Value 1 -PropertyType DWord -Force | Out-Null`
    // The script's own defaults are deliberately wrong: the snapshot has to win.
    const unapply = `
      Set-ItemProperty -Path '${key}' -Name 'Big' -Value 0 -Type DWord
      Set-ItemProperty -Path '${key}' -Name 'Mine' -Value 0 -Type DWord`

    const applied = run([{ name: "t", script: apply }])
    expect(applied.t.errors).toEqual([])
    expect(applied.t.captured).toHaveLength(5)
    expect(read()).toContain("Big=DWord:-2147483647")

    const restore = planRestore(recordApply({}, "t", applied.t.captured), "t")
    expect(run([{ name: "t", script: unapply, restore }]).t.errors).toEqual([])
    expect(read()).toBe(original)
  }, 60_000)

  it("reports errors per tweak and keeps running the others", () => {
    const runs = run([
      { name: "throws", script: "throw 'AGB broke'" },
      { name: "quiet", script: "Get-Item 'C:\\does-not-exist-agb'" },
      { name: "native", script: "cmd /c 'echo warning 1>&2'" },
      { name: "ok", script: "Write-Output 'fine'" },
    ])
    expect(runs.throws.errors[0]).toContain("AGB broke")
    expect(runs.quiet.errors).toHaveLength(1)
    expect(runs.native.errors).toEqual([])
    expect(runs.ok.errors).toEqual([])
  }, 60_000)

  it("reports warnings apart from errors, only for the tweak that gave them", () => {
    const runs = run([
      { name: "warns", script: "Write-AgbWarning 'optional step'" },
      { name: "ok", script: "Write-Output 'fine'" },
    ])
    expect(runs.warns).toMatchObject({ errors: [], warnings: ["optional step"] })
    expect(runs.ok.warnings).toEqual([])
  }, 60_000)

  it("does not install an app that AGB did not remove", () => {
    const value = { exists: true, kind: "DWord", data: "5" }
    const restore = [{ path: key.replace("HKCU:", "HKEY_CURRENT_USER"), name: "Mine", value }]
    const script = "Restore-AgbApp -Name 'AGB.DoesNotExist' -StoreId 'none'"
    const runs = run([{ name: "t", script, restore }])
    expect(runs.t).toMatchObject({ errors: [], warnings: [] })
  }, 60_000)
})
