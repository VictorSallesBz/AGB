import { ipcMain, app } from "electron"
import fs from "fs/promises"
import path from "path"
import { detectGPU } from "@main/gpu"
import { detectSystemTweaks } from "@main/detectTweaks"
import { applyNvidiaProfile, restoreNvidiaProfile } from "@main/nvidia"
import { readRecords, readStates, updateRecords, updateStates } from "@main/tweakRecords"
import { changedNothing, planBatchRestore, recordApply, recordUnapply } from "@main/tweakSnapshots"
import { runTweakScripts, type TweakMode, type TweakScript } from "@main/tweakRunner"
import {
  CANCELLED_MARKER,
  resolveTweakOutcome,
  UNVERIFIABLE_TWEAKS,
  type TweakOutcome,
} from "@main/tweakOutcome"
import log from "electron-log"

console.log = log.log
console.error = log.error
console.warn = log.warn

const NVIDIA_TWEAK = "optimize-nvidia-settings"
const tweaksDir = path.join(app.getAppPath(), "tweaks")

interface Tweak {
  name: string
  dirName: string
  psapply: string
  psunapply: string
  category?: string | string[]
  reversible?: boolean
  /** No longer offered: kept so that it can still be undone. */
  retired?: boolean
  [key: string]: any
}

let tweaksCache: Tweak[] | null = null

const readOptional = async (file: string): Promise<string> => {
  try {
    return (await fs.readFile(file, "utf8")).replace(/^\ufeff/, "")
  } catch (error: any) {
    if (error.code !== "ENOENT") console.warn(`Error reading ${file}:`, error)
    return ""
  }
}

async function loadTweaks(): Promise<Tweak[]> {
  if (tweaksCache) return tweaksCache
  const entries = await fs.readdir(tweaksDir, { withFileTypes: true })
  const tweaks: Tweak[] = []
  for (const dir of entries) {
    if (!dir.isDirectory()) continue
    const folder = path.join(tweaksDir, dir.name)
    const metaText = await readOptional(path.join(folder, "meta.json"))
    if (!metaText) continue

    let meta: any
    try {
      meta = JSON.parse(metaText)
    } catch (error) {
      console.warn(`Error reading meta.json for tweak: ${dir.name}`, error)
      continue
    }

    tweaks.push({
      ...meta,
      dirName: dir.name,
      name: meta.name || dir.name,
      psapply: await readOptional(path.join(folder, "apply.ps1")),
      psunapply: await readOptional(path.join(folder, "unapply.ps1")),
    })
  }
  tweaksCache = tweaks
  return tweaks
}

const needsDedicatedGpu = (tweak: Tweak): boolean =>
  tweak.name !== "disable-mpo" && [tweak.category ?? []].flat().some((c) => /gpu/i.test(c))

async function gpuProblem(tweak: Tweak): Promise<string | null> {
  const nvidia = tweak.name === NVIDIA_TWEAK
  const amd = tweak.name === "optimize-amd-settings"
  if (!nvidia && !amd && !needsDedicatedGpu(tweak)) return null
  const gpu = await detectGPU()
  if (needsDedicatedGpu(tweak) && !gpu.hasGPU) return "This tweak requires a dedicated GPU"
  if (nvidia && !gpu.isNvidia) return "This tweak is only for NVIDIA GPUs"
  if (amd && !gpu.isAmd) return "This tweak is only for AMD Radeon GPUs"
  return null
}

let detecting: Promise<Record<string, boolean>> | null = null

export function getMergedTweakStates(): Promise<Record<string, boolean>> {
  detecting ??= (async () => {
    const [detected, tweaks] = await Promise.all([detectSystemTweaks(), loadTweaks()])
    const verifiable = { ...detected }
    for (const name of UNVERIFIABLE_TWEAKS) delete verifiable[name]
    const valid = new Set(tweaks.map((t) => t.name))
    return updateStates((saved) =>
      Object.fromEntries(
        Object.entries({ ...saved, ...verifiable }).filter(([name]) => valid.has(name)),
      ),
    )
  })().finally(() => {
    detecting = null
  })
  return detecting
}

async function changeTweaks(
  names: string[],
  mode: TweakMode,
): Promise<Record<string, TweakOutcome>> {
  const outcomes: Record<string, TweakOutcome> = {}
  const tweaks = await loadTweaks()
  const { snapshots } = await readRecords()
  const before = await readStates()
  const scripts: TweakScript[] = []
  /** Already set like this by the user (a 24-hour clock, for example): not AGB's to undo. */
  const untouched = new Set<string>()

  for (const requested of new Set(names)) {
    const tweak = tweaks.find((t) => t.name === requested || t.dirName === requested)
    if (!tweak) {
      outcomes[requested] = { success: false, error: `Tweak not found: ${requested}` }
      continue
    }
    const { name } = tweak
    const problem =
      mode !== "apply"
        ? null
        : tweak.retired
          ? "This tweak was retired and can only be undone"
          : await gpuProblem(tweak)
    if (problem) {
      outcomes[name] = { success: false, error: problem }
      continue
    }
    if (name === NVIDIA_TWEAK) {
      outcomes[name] = mode === "apply" ? await applyNvidiaProfile() : await restoreNvidiaProfile()
      continue
    }
    const script = mode === "apply" ? tweak.psapply : tweak.psunapply
    if (!script) {
      outcomes[name] = { success: false, error: `No ${mode} script for ${name}` }
      continue
    }
    scripts.push({ name, script })
  }
  if (mode === "unapply") {
    const plans = planBatchRestore(
      snapshots,
      scripts.map(({ name }) => name),
    )
    for (const item of scripts) item.restore = plans[item.name]
  }

  if (scripts.length > 0) {
    const runs = await runTweakScripts(scripts, mode)
    const detected = await detectSystemTweaks()
    for (const { name, restore } of scripts) {
      outcomes[name] = resolveTweakOutcome(
        name,
        mode,
        runs[name].errors,
        detected,
        !!restore && restore.length > 0,
      )
      if (outcomes[name].success && runs[name].warnings.length > 0) {
        outcomes[name].warning = runs[name].warnings.join(" ")
        console.warn(`[tweak ${mode}] ${name}:`, outcomes[name].warning)
      }
      if (runs[name].errors.length > 0) {
        console.warn(`[tweak ${mode}] ${name}:`, outcomes[name], runs[name].errors)
      }
    }
    if (mode === "apply") {
      for (const { name } of scripts) {
        if (before[name] && changedNothing(runs[name].captured)) untouched.add(name)
      }
      // Also remembered for failed tweaks: some of their values may already have been written.
      await updateRecords((records) => ({
        ...records,
        snapshots: scripts.reduce(
          (store, { name }) => recordApply(store, name, runs[name].captured, before[name] === true),
          records.snapshots,
        ),
      }))
    }
  }

  const changed = Object.keys(outcomes).filter((name) => outcomes[name].success)
  const ours = changed.filter((name) => !untouched.has(name))
  if (changed.length > 0) {
    await updateRecords((records) => ({
      applied:
        mode === "apply"
          ? [...new Set([...records.applied, ...ours])]
          : records.applied.filter((name) => !changed.includes(name)),
      snapshots:
        mode === "apply" ? records.snapshots : changed.reduce(recordUnapply, records.snapshots),
    }))
    await updateStates((states) => ({
      ...states,
      ...Object.fromEntries(changed.map((name) => [name, mode === "apply"])),
    }))
  }
  return outcomes
}

// One change at a time: two overlapping runs could save each other's values as "original".
let changeQueue: Promise<unknown> = Promise.resolve()

function queueChange(names: string[], mode: TweakMode): Promise<Record<string, TweakOutcome>> {
  const run = changeQueue.then(() => changeTweaks(names, mode))
  changeQueue = run.catch(() => undefined)
  return run
}

async function changeOne(name: string, mode: TweakMode): Promise<TweakOutcome> {
  const outcomes = await queueChange([name], mode)
  const outcome = Object.values(outcomes)[0] ?? { success: false, error: "No result" }
  if (!outcome.success && outcome.error?.includes(CANCELLED_MARKER)) {
    return { success: false, cancelled: true }
  }
  return outcome
}

const asNames = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((name): name is string => typeof name === "string") : []

export const setupTweaksHandlers = (): void => {
  ipcMain.handle("tweak-states:load", async (): Promise<string> => {
    try {
      return JSON.stringify(await getMergedTweakStates())
    } catch (error) {
      console.error("Error loading tweak states:", error)
      return JSON.stringify(await readStates())
    }
  })

  ipcMain.handle("tweaks:fetch", () => loadTweaks())
  ipcMain.handle("tweak:apply", (_event, name: string) => changeOne(String(name), "apply"))
  ipcMain.handle("tweak:unapply", (_event, name: string) => changeOne(String(name), "unapply"))
  ipcMain.handle("tweak:apply-batch", (_event, names) => queueChange(asNames(names), "apply"))
  ipcMain.handle("tweak:unapply-batch", (_event, names) => queueChange(asNames(names), "unapply"))

  ipcMain.handle("tweak:active", async (): Promise<string[]> => {
    const states = await getMergedTweakStates().catch((error) => {
      console.error("Error detecting active tweaks:", error)
      return readStates()
    })
    return Object.keys(states).filter((key) => states[key])
  })

  ipcMain.handle(
    "tweak:applied-by-agb",
    async (): Promise<string[]> => (await readRecords()).applied,
  )
  console.log("[AGB main/tweakHandler.ts]: Tweak handlers setup complete")
}
