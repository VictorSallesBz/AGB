import { app } from "electron"
import fs from "fs/promises"
import path from "path"
import log from "electron-log"
import type { SnapshotStore } from "@main/tweakSnapshots"

export interface TweakRecords {
  /** Tweaks AGB itself applied, as opposed to settings the user already had. */
  applied: string[]
  snapshots: SnapshotStore
}

const recordsPath = (): string => path.join(app.getPath("userData"), "tweakRecords.json")
const statesPath = (): string => path.join(app.getPath("userData"), "tweakStates.json")

let queue: Promise<unknown> = Promise.resolve()

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task)
  queue = run.catch(() => undefined)
  return run
}

async function readJson<T>(file: string): Promise<T | null> {
  try {
    return JSON.parse(await fs.readFile(file, "utf8")) as T
  } catch (error: any) {
    if (error?.code !== "ENOENT") log.warn(`Could not read ${file}:`, error)
    return null
  }
}

/** Writes to a temporary file first so a crash can never leave a half-written JSON behind. */
async function writeJson(file: string, value: unknown): Promise<void> {
  await fs.mkdir(path.dirname(file), { recursive: true })
  const temp = `${file}.tmp`
  await fs.writeFile(temp, JSON.stringify(value, null, 2), "utf8")
  await fs.rename(temp, file)
}

async function loadStates(): Promise<Record<string, boolean>> {
  const states = (await readJson<Record<string, boolean>>(statesPath())) ?? {}
  const legacyKey = Object.keys(states).find(
    (k) => k.includes("power-plan") && k !== "agb-power-plan" && k !== "ultimate-performance-plan",
  )
  if (legacyKey) {
    if (states[legacyKey]) states["agb-power-plan"] = true
    delete states[legacyKey]
  }
  return states
}

async function loadRecords(): Promise<TweakRecords> {
  const records = await readJson<TweakRecords>(recordsPath())
  if (records) return { applied: records.applied ?? [], snapshots: records.snapshots ?? {} }
  // Older versions did not tell the two apart: treat what they saved as active as applied by AGB.
  const states = await loadStates()
  return { applied: Object.keys(states).filter((name) => states[name]), snapshots: {} }
}

export const readStates = (): Promise<Record<string, boolean>> => enqueue(loadStates)

export const updateStates = (
  updater: (states: Record<string, boolean>) => Record<string, boolean>,
): Promise<Record<string, boolean>> =>
  enqueue(async () => {
    // Persist the migration before the states it is based on are overwritten.
    if (!(await readJson(recordsPath()))) await writeJson(recordsPath(), await loadRecords())
    const next = updater(await loadStates())
    await writeJson(statesPath(), next)
    return next
  })

export const readRecords = (): Promise<TweakRecords> => enqueue(loadRecords)

export const updateRecords = (
  updater: (records: TweakRecords) => TweakRecords,
): Promise<TweakRecords> =>
  enqueue(async () => {
    const next = updater(await loadRecords())
    await writeJson(recordsPath(), next)
    return next
  })
