/**
 * Remembers what each registry value looked like before AGB touched it, so undoing a tweak
 * gives the user their own configuration back instead of a hard-coded "Windows default".
 *
 * Several tweaks can write the same value (e.g. telemetry and location tracking). A value is
 * only given back when the last tweak that uses it is undone.
 */

export interface RegistryValue {
  exists: boolean
  kind?: string
  /** DWord/QWord as decimal text, Binary as base64, MultiString as an array. */
  data?: string | string[]
}

export interface CapturedValue {
  path: string
  name: string
  before: RegistryValue
  after: RegistryValue
}

export interface SnapshotEntry {
  path: string
  name: string
  original: RegistryValue
  /** Tweak name to the value that tweak wrote, in the order they were applied. */
  owners: Record<string, RegistryValue>
}

export type SnapshotStore = Record<string, SnapshotEntry>

export interface RestoreOperation {
  path: string
  name: string
  value: RegistryValue
}

export const snapshotKey = (path: string, name: string): string => `${path}|${name}`.toLowerCase()

export function sameValue(a: RegistryValue, b: RegistryValue): boolean {
  if (!a.exists || !b.exists) return a.exists === b.exists
  return a.kind === b.kind && JSON.stringify(a.data) === JSON.stringify(b.data)
}

/** True when every value the script wrote was already there. */
export const changedNothing = (captured: CapturedValue[]): boolean =>
  captured.length > 0 && captured.every(({ before, after }) => sameValue(before, after))

/**
 * `alreadyActive`: the tweak was in effect before this run, so what was captured is the tweaked
 * state and not something to go back to. Undoing then falls back to the script's defaults.
 */
export function recordApply(
  store: SnapshotStore,
  tweak: string,
  captured: CapturedValue[],
  alreadyActive = false,
): SnapshotStore {
  const next: SnapshotStore = { ...store }
  for (const item of captured) {
    const key = snapshotKey(item.path, item.name)
    const existing = next[key]
    if (existing) {
      next[key] = { ...existing, owners: { ...existing.owners, [tweak]: item.after } }
    } else if (!alreadyActive) {
      next[key] = {
        path: item.path,
        name: item.name,
        original: item.before,
        owners: { [tweak]: item.after },
      }
    }
  }
  return next
}

/** What must be written to the registry when `tweak` is undone. */
export function planRestore(store: SnapshotStore, tweak: string): RestoreOperation[] {
  const operations: RestoreOperation[] = []
  for (const entry of Object.values(store)) {
    if (!(tweak in entry.owners)) continue
    const others = Object.keys(entry.owners).filter((owner) => owner !== tweak)
    const value = others.length > 0 ? entry.owners[others[others.length - 1]] : entry.original
    operations.push({ path: entry.path, name: entry.name, value })
  }
  return operations
}

/** Tweaks undone together: each one has to see the values as the ones before it leave them. */
export function planBatchRestore(
  store: SnapshotStore,
  tweaks: string[],
): Record<string, RestoreOperation[]> {
  const plans: Record<string, RestoreOperation[]> = {}
  let current = store
  for (const tweak of tweaks) {
    plans[tweak] = planRestore(current, tweak)
    current = recordUnapply(current, tweak)
  }
  return plans
}

export function recordUnapply(store: SnapshotStore, tweak: string): SnapshotStore {
  const next: SnapshotStore = {}
  for (const [key, entry] of Object.entries(store)) {
    if (!(tweak in entry.owners)) {
      next[key] = entry
      continue
    }
    const owners = { ...entry.owners }
    delete owners[tweak]
    if (Object.keys(owners).length > 0) next[key] = { ...entry, owners }
  }
  return next
}
