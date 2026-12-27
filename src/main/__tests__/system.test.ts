import { describe, expect, it, vi } from "vitest"

vi.mock("electron-log", () => ({ default: { log: vi.fn(), error: vi.fn(), warn: vi.fn() } }))
vi.mock("electron", () => ({
  app: { getPath: vi.fn(() => "") },
  shell: {},
  ipcMain: { handle: vi.fn() },
}))

const { describeSticks, parseCounters } = await import("@main/system")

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
