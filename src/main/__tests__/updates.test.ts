import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const { updater, state, send } = vi.hoisted(() => ({
  updater: { on: vi.fn(), setFeedURL: vi.fn(), checkForUpdates: vi.fn() },
  state: { isPackaged: true },
  send: vi.fn(),
}))
vi.mock("electron", () => ({ app: state, ipcMain: { handle: vi.fn() } }))
vi.mock("electron-updater", () => ({ autoUpdater: updater }))
vi.mock("electron-log", () => ({ default: { error: vi.fn() } }))

const HOUR = 60 * 60 * 1000

async function load(): Promise<typeof import("@main/updates")> {
  vi.resetModules()
  const updates = await import("@main/updates")
  updates.initAutoUpdater(() => ({ webContents: { send } }) as never)
  return updates
}

describe("update checks", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
    state.isPackaged = true
    updater.checkForUpdates.mockResolvedValue(null)
  })
  afterEach(() => vi.useRealTimers())

  it("checks on its own shortly after the app opens", async () => {
    const { startUpdateChecks } = await load()
    startUpdateChecks()
    await vi.advanceTimersByTimeAsync(5000)
    expect(updater.checkForUpdates).toHaveBeenCalledTimes(1)
  })

  it("tries again after a failed check, and stops once an update was announced", async () => {
    const { startUpdateChecks } = await load()
    updater.checkForUpdates.mockRejectedValueOnce(new Error("offline"))
    startUpdateChecks()
    await vi.advanceTimersByTimeAsync(HOUR)
    expect(updater.checkForUpdates).toHaveBeenCalledTimes(2)

    const available = updater.on.mock.calls.find(([name]) => name === "update-available")![1]
    available({ version: "9.9.9" })
    expect(send).toHaveBeenCalledWith(
      "updater:available",
      expect.objectContaining({ version: "9.9.9" }),
    )
    await vi.advanceTimersByTimeAsync(5 * HOUR)
    expect(updater.checkForUpdates).toHaveBeenCalledTimes(2)
  })

  it("does not start a second series when the window is created again", async () => {
    const { startUpdateChecks } = await load()
    startUpdateChecks()
    startUpdateChecks()
    await vi.advanceTimersByTimeAsync(HOUR)
    expect(updater.checkForUpdates).toHaveBeenCalledTimes(2)
  })

  it("does nothing in development", async () => {
    state.isPackaged = false
    const { startUpdateChecks } = await load()
    startUpdateChecks()
    await vi.advanceTimersByTimeAsync(HOUR)
    expect(updater.checkForUpdates).not.toHaveBeenCalled()
  })
})
