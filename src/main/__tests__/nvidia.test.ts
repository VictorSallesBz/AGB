import { beforeEach, describe, expect, it, vi } from "vitest"
import fs from "fs"
import os from "os"
import path from "path"

const mocks = vi.hoisted(() => ({
  userData: "",
  importError: null as Error | null,
  matches: [] as string[],
}))

vi.mock("electron", () => ({
  app: { isPackaged: false, getAppPath: () => "", getPath: () => mocks.userData },
}))
vi.mock("child_process", () => ({
  execFile: (_file: string, _args: string[], _options: object, done: (e: Error | null) => void) =>
    done(mocks.importError),
}))
vi.mock("@main/powershell", () => ({
  psQuote: String,
  executePowerShell: async ({ name }: { name: string }) => {
    if (name === "nvidia-backup") fs.writeFileSync(backup(), "{}")
    return { success: true, output: name === "nvidia-verify" ? mocks.matches.shift() : "" }
  },
}))

import { applyNvidiaProfile, profileWasKept } from "@main/nvidia"

const backup = (): string => path.join(mocks.userData, "nvidiaProfileBackup.json")

describe("applyNvidiaProfile", () => {
  beforeEach(() => {
    mocks.userData = fs.mkdtempSync(path.join(os.tmpdir(), "agb nvidia "))
    mocks.importError = null
    return () => fs.rmSync(mocks.userData, { recursive: true, force: true })
  })

  it("keeps the backup after applying", async () => {
    mocks.matches = ["48/90", "65/90"]
    expect(await applyNvidiaProfile()).toEqual({ success: true })
    expect(fs.existsSync(backup())).toBe(true)
  })

  it("fails again on a second attempt when nothing is applied", async () => {
    mocks.importError = new Error("EACCES")
    mocks.matches = ["48/90", "48/90"]
    expect(await applyNvidiaProfile()).toEqual({ success: false, error: "EACCES" })
    mocks.importError = null
    mocks.matches = ["48/90", "48/90"]
    expect((await applyNvidiaProfile()).success).toBe(false)
    expect(fs.existsSync(backup())).toBe(false)
  })

  it("keeps the backup when a failed import changed part of the settings", async () => {
    mocks.importError = new Error("timeout")
    mocks.matches = ["48/90", "55/90"]
    expect((await applyNvidiaProfile()).success).toBe(false)
    expect(fs.existsSync(backup())).toBe(true)
  })
})
describe("profileWasKept", () => {
  it("is not fooled by settings that already matched before", () => {
    expect(profileWasKept(48, { matching: 48, wanted: 90 }, true)).toBe(false)
    expect(profileWasKept(48, { matching: 85, wanted: 90 }, true)).toBe(true)
  })

  it("accepts a complete profile and a second application", () => {
    expect(profileWasKept(90, { matching: 90, wanted: 90 }, true)).toBe(true)
    expect(profileWasKept(85, { matching: 85, wanted: 90 }, false)).toBe(true)
  })

  it("fails when nothing was kept", () => {
    expect(profileWasKept(null, { matching: 0, wanted: 90 }, false)).toBe(false)
  })
})
