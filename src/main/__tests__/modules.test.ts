import { execFileSync } from "child_process"
import fs from "fs"
import os from "os"
import path from "path"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("electron-log", () => ({ default: { log: vi.fn(), error: vi.fn(), warn: vi.fn() } }))
vi.mock("electron", () => ({
  app: { getPath: () => os.tmpdir() },
  dialog: {},
  shell: {},
  ipcMain: { handle: vi.fn() },
}))

const { sweep } = await import("@main/cleanups")
const { mergeGpuPreference, mergeLayers, UTILITY_SCRIPTS } = await import("@main/utilities")
const { CHECKUP_SCRIPT } = await import("@main/performance")
const { buildRestoreScript, parseSession } = await import("@main/gameMode")
const { buildToggleScript, STARTUP_SCRIPT } = await import("@main/startupApps")
const { DETECTION_SCRIPT } = await import("@main/detectTweaks")
const { isAllowedExternalUrl, isSamePage } = await import("@main/externalLinks")

/** Parses without running: these scripts change the machine. */
function syntaxErrors(scripts: Record<string, string>): string[] {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "agb-parse-")), "scripts.json")
  fs.writeFileSync(file, "\ufeff" + JSON.stringify(scripts))
  const command = `
$scripts = Get-Content -LiteralPath '${file.replace(/'/g, "''")}' -Raw -Encoding UTF8 | ConvertFrom-Json
foreach ($p in $scripts.PSObject.Properties) {
  $errors = $null
  $ast = [System.Management.Automation.Language.Parser]::ParseInput($p.Value, [ref]$null, [ref]$errors)
  foreach ($e in $errors) { "$($p.Name): $($e.Message)" }
  # A wrong pattern only fails when it is used, where a catch may hide it.
  $isMatch = { $args[0] -is [System.Management.Automation.Language.BinaryExpressionAst] -and "$($args[0].Operator)" -match 'match|replace|split' }
  foreach ($m in $ast.FindAll($isMatch, $true)) {
    $right = $m.Right
    if ($right -is [System.Management.Automation.Language.ArrayLiteralAst]) { $right = $right.Elements[0] }
    if ($right -isnot [System.Management.Automation.Language.StringConstantExpressionAst]) { continue }
    try { [void][regex]$right.Value } catch { "$($p.Name): $($_.Exception.Message)" }
  }
}`
  const output = execFileSync("powershell.exe", ["-NoProfile", "-Command", command], {
    encoding: "utf8",
  })
  fs.rmSync(path.dirname(file), { recursive: true })
  return output.split(/\r?\n/).filter(Boolean)
}

describe("sweep", () => {
  let base: string
  beforeEach(() => {
    base = fs.mkdtempSync(path.join(os.tmpdir(), "agb-sweep-"))
  })
  afterEach(() => fs.rmSync(base, { recursive: true, force: true }))

  const put = (name: string, size: number, ageHours = 0): string => {
    const file = path.join(base, name)
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, "x".repeat(size))
    const when = new Date(Date.now() - ageHours * 3600_000)
    fs.utimesSync(file, when, when)
    return file
  }

  it("measures without deleting, then deletes the content and keeps the folder", async () => {
    put("cache/a.bin", 10)
    put("cache/sub/b.bin", 5)
    const folder = path.join(base, "cache")
    expect(await sweep({ folder }, false)).toEqual({ bytes: 15, failed: 0 })
    expect(fs.readdirSync(folder)).toHaveLength(2)
    expect(await sweep({ folder }, true)).toEqual({ bytes: 15, failed: 0 })
    expect(fs.readdirSync(folder)).toEqual([])
  })

  it("never follows a junction out of the folder", async () => {
    const outside = put("documents/important.txt", 7)
    put("cache/a.bin", 1)
    fs.symlinkSync(path.dirname(outside), path.join(base, "cache", "link"), "junction")
    expect((await sweep({ folder: path.join(base, "cache") }, true)).bytes).toBe(1)
    expect(fs.existsSync(outside)).toBe(true)
  })

  it("leaves recent files alone", async () => {
    // The creation date counts too, and it is now for every file written here.
    const file = put("cache/installer.tmp", 3, 48)
    expect((await sweep({ folder: path.join(base, "cache"), minAgeHours: 24 }, true)).bytes).toBe(0)
    expect(fs.existsSync(file)).toBe(true)
  })

  it("only takes the files that match", async () => {
    put("cache/thumbcache_96.db", 4)
    const other = put("cache/settings.db", 4)
    await sweep({ folder: path.join(base, "cache"), match: /^thumbcache_.*\.db$/i }, true)
    expect(fs.readdirSync(path.join(base, "cache"))).toEqual([path.basename(other)])
  })

  it("treats a missing folder as empty", async () => {
    expect(await sweep({ folder: path.join(base, "none") }, true)).toEqual({ bytes: 0, failed: 0 })
  })
})

describe("per-game settings", () => {
  it("keeps what was already set for the game", () => {
    expect(mergeGpuPreference(null)).toBe("GpuPreference=2;")
    expect(mergeGpuPreference("AutoHDREnable=2097;GpuPreference=1;")).toBe(
      "AutoHDREnable=2097;GpuPreference=2;",
    )
    expect(mergeLayers(null)).toBe("~ DISABLEDXMAXIMIZEDWINDOWEDMODE HIGHDPIAWARE")
    expect(mergeLayers("~ RUNASADMIN HIGHDPIAWARE")).toBe(
      "~ RUNASADMIN HIGHDPIAWARE DISABLEDXMAXIMIZEDWINDOWEDMODE",
    )
  })
})

describe("game mode session", () => {
  const plan = "381b4222-f694-41f0-9685-ff5bb260df2e"

  it("reads the session saved by version 1.0.0", () => {
    const session = parseSession({ previousPowerPlan: plan, wSearchWasRunning: true })
    expect(session).toMatchObject({ previousPowerPlan: plan, services: ["WSearch"], toasts: null })
  })

  it("ignores values that are not a plan or a known service", () => {
    const session = parseSession({
      previousPowerPlan: "x; calc",
      services: ["WSearch", "x'; calc"],
    })
    expect(session).toMatchObject({ previousPowerPlan: "", services: ["WSearch"] })
    expect(parseSession(null)).toBeNull()
  })

  it("restores exactly what was saved", () => {
    const base = { previousPowerPlan: plan, services: ["BITS"], activatedAt: 1 }
    const script = buildRestoreScript({ ...base, toasts: null })
    expect(script).toContain(`powercfg /setactive ${plan}`)
    expect(script).toContain("Start-Service -Name 'BITS'")
    expect(script).not.toContain("WSearch")
    expect(script).toContain("Remove-ItemProperty")
    expect(buildRestoreScript({ ...base, toasts: 1 })).toContain("-Value 1")
  })
})

describe("startup items", () => {
  const item = (fields: object): any => ({ id: "x", name: "It's $app", enabled: true, ...fields })

  it("writes 32-bit programs to their own key", () => {
    const script = buildToggleScript(item({ sourceType: "registry", location: "HKLM32" }), false)
    expect(script).toContain("LocalMachine.CreateSubKey")
    expect(script).toContain("Run32'")
    expect(script).toContain("'It''s $app'")
    expect(script).toContain("$bytes[0] = 3")
  })

  it("does nothing for an unknown origin", () => {
    expect(buildToggleScript(item({ sourceType: "registry", location: "Other" }), true)).toBeNull()
  })
})

describe("external links", () => {
  it("opens only web pages and mail", () => {
    expect(isAllowedExternalUrl("https://example.com")).toBe(true)
    expect(isAllowedExternalUrl("mailto:a@b.c")).toBe(true)
    for (const url of ["file:///C:/Windows/System32/calc.exe", "ms-settings:x", "http://a", "x"]) {
      expect(isAllowedExternalUrl(url)).toBe(false)
    }
  })

  it("lets the window stay on its own page, and only there", () => {
    const page = "file:///D:/Meus%20Apps/AGB/index.html"
    expect(isSamePage("file:///d:/Meus Apps/AGB/index.html#/tweaks", page)).toBe(true)
    expect(isSamePage("http://localhost:5173/#/dns", "http://localhost:5173")).toBe(true)
    for (const url of [
      "file:///D:/Meus%20Apps/AGB/index.html.exe",
      "file://server/D:/Meus%20Apps/AGB/index.html",
      "https://example.com/D:/Meus%20Apps/AGB/index.html",
      "data:text/html,x",
      "x",
    ]) {
      expect(isSamePage(url, page), url).toBe(false)
    }
    expect(isSamePage("http://localhost:5173.evil.com/", "http://localhost:5173")).toBe(false)
  })
})

describe("embedded scripts", () => {
  it("have valid PowerShell 5.1 syntax", () => {
    const item: any = { name: "A'b", serviceName: "S", taskPath: "\\x\\", fileName: "a.lnk" }
    const tweakFiles = Object.fromEntries(
      fs
        .readdirSync("tweaks", { recursive: true, encoding: "utf8" })
        .filter((file) => file.endsWith(".ps1"))
        .map((file) => [file, fs.readFileSync(path.join("tweaks", file), "utf8")]),
    )
    expect(Object.keys(tweakFiles).length).toBeGreaterThan(100)
    const toggle = (sourceType: string, location: string): string =>
      buildToggleScript({ ...item, sourceType, location }, false)!
    expect(
      syntaxErrors({
        ...UTILITY_SCRIPTS,
        ...tweakFiles,
        detection: DETECTION_SCRIPT,
        startup: STARTUP_SCRIPT,
        checkup: CHECKUP_SCRIPT,
        toggleRun: toggle("registry", "HKCU"),
        toggleFolder: toggle("folder", "FolderUser"),
        toggleService: toggle("service", "Service"),
        toggleTask: toggle("task", "Task"),
      }),
    ).toEqual([])
  }, 30000)
})
