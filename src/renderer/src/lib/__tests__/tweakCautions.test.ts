import { describe, expect, it } from "vitest"
import { fpsEffect, tweakCaution } from "../tweakCautions"
import { getFilteredProfileTweaks } from "../profileUtils"

const GB = 1024 ** 3
const skips = (name: string, info: object): boolean | undefined =>
  tweakCaution(name, info, "pt")?.skip

describe("tweakCaution", () => {
  it("keeps power plans and Game Bar removal away from dual-chiplet X3D processors", () => {
    for (const cpu of [
      "AMD Ryzen 9 7900X3D 12-Core Processor",
      "AMD Ryzen 9 7950X3D 16-Core Processor",
      "AMD Ryzen 9 9950X3D 16-Core Processor",
      "AMD Ryzen 9 7945HX3D with Radeon Graphics",
      "AMD Ryzen 9 9955HX3D 16-Core Processor",
    ]) {
      expect(skips("agb-power-plan", { cpu_model: cpu }), cpu).toBe(true)
      expect(skips("disable-gamebar", { cpu_model: cpu }), cpu).toBe(true)
    }
    for (const cpu of [
      "AMD Ryzen 7 7800X3D 8-Core Processor",
      "AMD Ryzen 7 9800X3D 8-Core Processor",
      "AMD Ryzen 9 7950X 16-Core Processor",
      "AMD Ryzen 9 9950X3D2 16-Core Processor",
      "13th Gen Intel(R) Core(TM) i7-13700K",
    ]) {
      expect(tweakCaution("agb-power-plan", { cpu_model: cpu }, "pt"), cpu).toBeNull()
    }
  })

  it("follows the video memory and the generation of the card for HAGS", () => {
    const hags = (gpu_model: string, vram: string): boolean | undefined =>
      skips("enable-hags", { gpu_model, vram })
    expect(hags("NVIDIA GeForce GTX 970", "4 GB")).toBe(true)
    expect(hags("AMD Radeon RX 580", "8 GB")).toBe(true)
    expect(hags("NVIDIA GeForce GTX 1060 6GB", "6 GB")).toBe(true)
    expect(hags("NVIDIA GeForce RTX 4060", "8 GB")).toBe(false)
    expect(hags("AMD Radeon RX 7800 XT", "16 GB")).toBeUndefined()
    expect(hags("NVIDIA GeForce RTX 4070 Ti", "12 GB")).toBeUndefined()
    expect(hags("NVIDIA GeForce RTX 4070 Ti", "N/A")).toBeUndefined()
  })

  it("follows the memory, the disk and the kind of computer", () => {
    expect(skips("disable-memory-compression", { memory_total: 7.9 * GB })).toBe(true)
    expect(skips("disable-memory-compression", { memory_total: 15.8 * GB })).toBeUndefined()
    expect(skips("disable-sysmain", { system_drive_hdd: true })).toBe(true)
    expect(skips("disable-sysmain", { system_drive_hdd: false })).toBeUndefined()
    expect(skips("agb-power-plan", { is_laptop: true })).toBe(false)
    expect(skips("optimize-discord", { cpu_cores: 4 })).toBe(false)
  })

  it("says nothing while the computer is still unknown", () => {
    for (const name of ["agb-power-plan", "enable-hags", "disable-memory-compression"]) {
      expect(tweakCaution(name, {}, "pt")).toBeNull()
      expect(tweakCaution(name, undefined, "pt")).toBeNull()
    }
  })

  it("leaves out of the profiles only what is likely to hurt", () => {
    const names = ["agb-power-plan", "enable-hags", "enable-game-mode"]
    expect(getFilteredProfileTweaks(names, { cpu_model: "AMD Ryzen 9 7950X3D" })).toEqual([
      "enable-hags",
      "enable-game-mode",
    ])
    expect(getFilteredProfileTweaks(names, { is_laptop: true, vram: "8 GB" })).toEqual(names)
  })
})

describe("fpsEffect", () => {
  it("covers performance tweaks and stays out of the others", () => {
    expect(fpsEffect("disable-mouse-acceleration", ["Performance", "Gaming"], "pt")).toContain(
      "não muda",
    )
    expect(fpsEffect("enable-hags", ["GPU"], "en")).toContain("varies")
    expect(fpsEffect("show-hidden-files", ["Appearance"], "pt")).toBeNull()
  })
})
