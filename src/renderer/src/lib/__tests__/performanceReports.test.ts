import { describe, expect, it } from "vitest"
import {
  checkupItems,
  compareRuns,
  type CheckupFacts,
  type CheckupItem,
  type FpsRun,
} from "../performanceReports"

const display = {
  name: "\\\\.\\DISPLAY1",
  adapter: "NVIDIA GeForce RTX 4070 Ti",
  width: 2560,
  height: 1440,
  hz: 165,
  maxHz: 165,
  integrated: false,
  noDriver: false,
}
const healthy: CheckupFacts = {
  displays: [display],
  memory: [
    { rated: 6800, speed: 6800, type: 34 },
    { rated: 6800, speed: 6800, type: 34 },
  ],
  freeGb: 300,
  freePercent: 30,
  pageFile: true,
  laptop: false,
  onBattery: false,
  powerSaver: false,
  dedicatedGpu: true,
  pcie: { width: 16, maxWidth: 16 },
  bar: { size: 16384, vram: 12282 },
}
const status = (change: Partial<CheckupFacts>, id: string): CheckupItem["status"] | undefined =>
  checkupItems({ ...healthy, ...change }, "pt").find((item) => item.id === id)?.status

describe("checkupItems", () => {
  it("finds nothing wrong in a healthy computer", () => {
    expect(checkupItems(healthy, "pt").every((item) => item.status === "good")).toBe(true)
  })

  it("points out what costs performance, most serious first", () => {
    expect(status({ displays: [{ ...display, hz: 60 }] }, "refresh-0")).toBe("bad")
    expect(status({ displays: [{ ...display, hz: 143, maxHz: 144 }] }, "refresh-0")).toBe("good")
    expect(status({ displays: [{ ...display, integrated: true }] }, "cable")).toBe("bad")
    expect(status({ displays: [{ ...display, noDriver: true }] }, "driver")).toBe("bad")
    expect(status({ memory: [{ rated: 6000, speed: 4800, type: 34 }] }, "memory-speed")).toBe("bad")
    expect(status({ memory: [{ rated: 2666, speed: 2666, type: 26 }] }, "memory-speed")).toBe(
      "check",
    )
    expect(status({ memory: [healthy.memory[0]] }, "memory-sticks")).toBe("check")
    expect(status({ pcie: { width: 8, maxWidth: 16 } }, "pcie")).toBe("check")
    expect(status({ bar: { size: 256, vram: 12282 } }, "rebar")).toBe("check")
    expect(status({ freePercent: 4 }, "disk")).toBe("bad")
    expect(status({ pageFile: false }, "page-file")).toBe("bad")
    expect(status({ powerSaver: true }, "power")).toBe("bad")
    expect(checkupItems({ ...healthy, pageFile: false }, "en")[0].id).toBe("page-file")
  })

  it("does not blame laptops for their wiring and copes with missing facts", () => {
    const integrated = [{ ...display, integrated: true }]
    expect(status({ laptop: true, displays: integrated }, "cable")).toBeUndefined()
    const empty = { memory: [], displays: [], pcie: null, bar: null, freeGb: null }
    expect(() => checkupItems({ ...healthy, ...empty, freePercent: null }, "en")).not.toThrow()
  })
})

describe("compareRuns", () => {
  let id = 0
  const runs = (label: FpsRun["label"], ...averages: number[]): FpsRun[] =>
    averages.map((average) => ({
      id: String(id++),
      date: "",
      game: "game.exe",
      label,
      seconds: 60,
      frames: 6000,
      average,
      low1: average / 2,
    }))
  const verdict = (...lists: FpsRun[][]): string => compareRuns(lists.flat())[0].verdict

  it("only calls it a gain above the variation between runs", () => {
    expect(verdict(runs("before", 100, 101, 99), runs("after", 110, 111, 109))).toBe("better")
    expect(verdict(runs("before", 100, 101, 99), runs("after", 90, 91, 89))).toBe("worse")
    expect(verdict(runs("before", 100, 101, 100), runs("after", 101, 102, 101))).toBe("noise")
    expect(verdict(runs("before", 90, 110, 100), runs("after", 105, 112, 108))).toBe("noise")
  })

  it("asks for more measurements before concluding", () => {
    expect(verdict(runs("before", 100))).toBe("missing")
    expect(verdict(runs("before", 100), runs("after", 150))).toBe("few")
  })

  it("compares each game with itself", () => {
    const other = runs("after", 300).map((run) => ({ ...run, game: "other.exe" }))
    const result = compareRuns([...runs("before", 100), ...runs("after", 110), ...other])
    expect(result.map(({ game }) => game)).toEqual(["game.exe", "other.exe"])
    expect(result[0].gain).toBeCloseTo(10)
  })
})
