import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("electron-log", () => ({ default: { log: vi.fn(), error: vi.fn(), warn: vi.fn() } }))
const { app, executePowerShell, state } = vi.hoisted(() => ({
  app: {
    isPackaged: true,
    getPath: vi.fn(() => ""),
    getAppPath: vi.fn(() => "C:\\agb"),
    exit: vi.fn(),
    requestSingleInstanceLock: vi.fn(() => true),
    releaseSingleInstanceLock: vi.fn(),
  },
  executePowerShell: vi.fn(),
  state: { admin: false },
}))
vi.mock("electron", () => ({ app, shell: {}, ipcMain: { handle: vi.fn() } }))
vi.mock("@main/powershell", async (original) => ({
  ...(await original<typeof import("@main/powershell")>()),
  executePowerShell,
}))
vi.mock("child_process", () => ({
  execFile: (_file: string, _args: string[], _options: unknown, done: (e: unknown) => void) =>
    done(state.admin ? null : Object.assign(new Error("denied"), { code: 1 })),
}))

const { describeSticks, parseCounters } = await import("@main/system")

describe("elevateOnStart", () => {
  const argv = process.argv
  let elevateOnStart: () => Promise<boolean>

  beforeEach(async () => {
    vi.clearAllMocks()
    // The administrator check is remembered by the module.
    vi.resetModules()
    ;({ elevateOnStart } = await import("@main/system"))
    app.isPackaged = true
    state.admin = false
    executePowerShell.mockResolvedValue({ success: true })
  })
  afterEach(() => {
    process.argv = argv
  })

  it("hands over to an elevated instance", async () => {
    expect(await elevateOnStart()).toBe(true)
    expect(executePowerShell.mock.calls[0][0].script).toContain("-ArgumentList '--elevated' -Verb")
    expect(app.exit).toHaveBeenCalledWith(0)
  })

  it("keeps running when the permission is refused", async () => {
    executePowerShell.mockResolvedValue({ success: false, error: "canceled" })
    expect(await elevateOnStart()).toBe(false)
    expect(app.exit).not.toHaveBeenCalled()
  })

  it("does not ask when it is already elevated, already asked or in development", async () => {
    process.argv = [...argv, "--elevated"]
    expect(await elevateOnStart()).toBe(false)
    process.argv = argv
    app.isPackaged = false
    expect(await elevateOnStart()).toBe(false)
    app.isPackaged = true
    state.admin = true
    expect(await elevateOnStart()).toBe(false)
    expect(executePowerShell).not.toHaveBeenCalled()
  })
})

describe("executable manifest", () => {
  it("does not require administrator, which stops the sandboxed processes from starting", async () => {
    const { build } = (await import("../../../package.json")).default
    expect(build.win.requestedExecutionLevel).toBe("asInvoker")
  })
})

const GB = 1024 ** 3

describe("describeSticks", () => {
  it("groups equal sticks", () => {
    expect(describeSticks([16 * GB, 16 * GB])).toBe("2x 16 GB")
    expect(describeSticks([8 * GB, 16 * GB])).toBe("1x 8 GB + 1x 16 GB")
    expect(describeSticks([])).toBe("")
  })
})

describe("parseCounters", () => {
  it("reads the temperature and every disk", () => {
    const disk = (name: string) => ({
      Name: name,
      PercentDiskTime: 250,
      DiskReadBytesPerSec: 10,
      DiskWriteBytesPerSec: 20,
    })
    const result = parseCounters(
      JSON.stringify({ temperature: 3182, disks: [disk("C:"), disk("d:")] }),
    )
    expect(result.temperature).toBe(45)
    expect(result.disks).toEqual({
      "C:": { activity: 100, readSpeedSec: 10, writeSpeedSec: 20 },
      "D:": { activity: 100, readSpeedSec: 10, writeSpeedSec: 20 },
    })
  })

  it("has no temperature when Windows does not report one", () => {
    expect(parseCounters('{"temperature":null,"disks":[]}')).toEqual({
      temperature: null,
      disks: {},
    })
  })
})
