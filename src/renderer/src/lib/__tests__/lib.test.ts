import { describe, it, expect } from "vitest"
import type { Tweak } from "@/types/index"
import { formatBytes } from "../format"
import { needsRestart, planFor, summarize } from "../tweakPlan"
import {
  antiCheatReport,
  gameReport,
  restoredGamesReport,
  timerReport,
  type TimerReport,
} from "../utilityReports"

const tweak = (name: string, extra: Partial<Tweak> = {}): Tweak =>
  ({ name, reversible: true, ...extra }) as Tweak

describe("formatBytes", () => {
  it.each([
    [0, "0 B"],
    [-5, "0 B"],
    [NaN, "0 B"],
    [512, "512 B"],
    [1024, "1.00 KB"],
    [1.5 * 1024 ** 3, "1.50 GB"],
    [2048 * 1024 ** 4, "2048.00 TB"],
  ])("formats %s as %s", (bytes, text) => expect(formatBytes(bytes)).toBe(text))
})

describe("planFor", () => {
  const tweaks = [
    tweak("a"),
    tweak("b"),
    tweak("c"),
    tweak("fixed", { reversible: false }),
    tweak("restarts", { restart: true }),
  ]

  it("applies only what is missing and exists", () => {
    const plan = planFor("P", ["a", "a", "b", "ghost"], ["b"], [], tweaks)
    expect(plan).toEqual({ title: "P", apply: ["a"], revert: [] })
  })

  it("never reverts what the user had configured before AGB", () => {
    expect(planFor("P", ["a"], ["b", "c"], ["c"], tweaks).revert).toEqual(["c"])
  })

  it("never reverts what cannot be undone or is outside the scope", () => {
    const active = ["b", "c", "fixed"]
    expect(planFor("P", [], active, active, tweaks).revert).toEqual(["b", "c"])
    expect(planFor("P", [], active, active, tweaks, new Set(["b"])).revert).toEqual(["b"])
  })

  it("knows when a restart is needed", () => {
    expect(needsRestart(["a"], tweaks)).toBe(false)
    expect(needsRestart(["a", "restarts"], tweaks)).toBe(true)
  })
})

describe("summarize", () => {
  it("separates successes, failures and cancellations", () => {
    const result = summarize(
      { a: { success: true }, b: { success: false, error: "denied" } },
      { c: { success: true }, d: { success: false, cancelled: true }, e: { success: false } },
    )
    expect(result).toEqual({
      applied: ["a"],
      reverted: ["c"],
      warnings: [],
      failed: [
        { name: "e", error: "" },
        { name: "b", error: "denied" },
      ],
    })
  })
})

describe("timerReport", () => {
  const facts: TimerReport = {
    cpu: " Intel Core ",
    vendor: "GenuineIntel",
    powerPlan: "",
    resolutionMs: 1,
    averageMs: 1.5,
    p99Ms: 1.9,
    worstMs: 4,
    devices: [],
  }

  it("does not offer drivers when nothing is wrong", () => {
    const report = timerReport(facts, true)
    expect(report.driverVendor).toBeUndefined()
    expect(report.lines[0].value).toBe("Intel Core")
    expect(report.notes[0]).toContain("estável")
    expect(report.lines.some((line) => line.tone === "warning")).toBe(false)
  })

  it("accepts a single device, which PowerShell does not send as a list", () => {
    const devices = { name: "Audio", status: "Error" } as unknown as TimerReport["devices"]
    const report = timerReport({ ...facts, p99Ms: 9, devices }, false)
    expect(report.driverVendor).toBe("intel")
    expect(report.lines.filter((line) => line.tone === "warning")).toHaveLength(2)
  })
})

describe("antiCheatReport", () => {
  it("only says that everything is on when it is", () => {
    const ready = { tpm: "ready", secureBoot: "on", vbs: "on", hvci: "on" } as const
    expect(antiCheatReport(ready, true).notes[0]).toBe("Todos os itens verificados estão ativos.")
    const unknown = antiCheatReport({ ...ready, tpm: "unknown" }, true)
    expect(unknown.notes.join(" ")).not.toContain("Todos os itens")
    expect(unknown.notes[0]).toContain("administrador")
  })

  it("explains what is missing", () => {
    const report = antiCheatReport(
      { tpm: "disabled", secureBoot: "unsupported", vbs: "off", hvci: "off" },
      false,
    )
    expect(report.lines[0].tone).toBe("warning")
    expect(report.notes).toHaveLength(4)
  })
})

describe("game reports", () => {
  it("shows the game that was changed", () => {
    expect(gameReport({ exe: "C:\\Game\\a.exe" }, true).lines[0].value).toBe("C:\\Game\\a.exe")
  })

  it("lists the restored games or says there were none", () => {
    expect(restoredGamesReport({ restored: ["a.exe", "b.exe"] }, false).lines).toHaveLength(2)
    expect(restoredGamesReport({ restored: [] }, true).notes[0]).toContain("Nenhum jogo")
  })
})
