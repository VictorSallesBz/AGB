import { describe, expect, it } from "vitest"
import { FrameCollector, summarize } from "@main/fpsMath"

const HEADER =
  "Application,ProcessID,SwapChainAddress,Runtime,SyncInterval,PresentFlags,Dropped,TimeInSeconds,msInPresentAPI,msBetweenPresents"
const row = (app: string, pid: number, chain: string, ms: string): string =>
  `${app},${pid},${chain},DXGI,0,512,0,1.5,0.1,${ms}`

describe("summarize", () => {
  it("averages frames over time, not frame rates", () => {
    expect(summarize([10, 30])).toMatchObject({ average: 50, frames: 2 })
  })

  it("uses the slowest 1% of the frames for the 1% low", () => {
    const times = [...Array(990).fill(10), ...Array(10).fill(50)]
    expect(summarize(times)).toMatchObject({ low1: 20, frames: 1000, seconds: 10.4 })
  })
})

describe("FrameCollector", () => {
  const collect = (...lines: string[]): FrameCollector => {
    const frames = new FrameCollector()
    for (const line of lines) frames.add(line)
    return frames
  }

  it("picks the program with the most frames and ignores the desktop", () => {
    const frames = collect(
      "warning: something before the header",
      HEADER,
      ...Array(9).fill(row("dwm.exe", 1, "0x1", "6")),
      ...Array(9).fill(row("Discord.exe", 2, "0x1", "6")),
      ...Array(3).fill(row("launcher.exe", 3, "0x1", "16")),
      ...Array(5).fill(row("cs2.exe", 4, "0x1", "4\r")),
      ...Array(2).fill(row("cs2.exe", 4, "0x2", "16")),
    )
    expect(frames.game()).toEqual({ app: "cs2.exe", times: [4, 4, 4, 4, 4] })
  })

  it("ignores broken lines and has no game when nothing was drawn", () => {
    expect(collect(HEADER, "", row("a.exe", 1, "0x1", "NA"), "cut,li").game()).toBeNull()
    expect(collect(row("a.exe", 1, "0x1", "5")).game()).toBeNull()
  })
})
