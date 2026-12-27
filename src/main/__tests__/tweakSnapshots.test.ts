import { describe, expect, it } from "vitest"
import {
  changedNothing,
  planBatchRestore,
  planRestore,
  recordApply,
  recordUnapply,
  type CapturedValue,
  type RegistryValue,
} from "@main/tweakSnapshots"

const dword = (data: string): RegistryValue => ({ exists: true, kind: "DWord", data })
const missing: RegistryValue = { exists: false }
const captured = (name: string, before: RegistryValue, after: RegistryValue): CapturedValue => ({
  path: "HKEY_CURRENT_USER\\Software\\Test",
  name,
  before,
  after,
})

describe("tweak snapshots", () => {
  it("gives the user's own value back", () => {
    const store = recordApply({}, "a", [captured("V", dword("7"), dword("0"))])
    expect(planRestore(store, "a")).toMatchObject([{ name: "V", value: dword("7") }])
    expect(recordUnapply(store, "a")).toEqual({})
  })

  it("restores a missing value as missing", () => {
    const store = recordApply({}, "a", [captured("V", missing, dword("1"))])
    expect(planRestore(store, "a")[0].value.exists).toBe(false)
  })

  it("keeps the first original when a tweak is applied again", () => {
    let store = recordApply({}, "a", [captured("V", dword("7"), dword("0"))])
    store = recordApply(store, "a", [captured("V", dword("0"), dword("0"))], true)
    expect(planRestore(store, "a")[0].value).toEqual(dword("7"))
  })

  it("does not mistake an already tweaked state for the original", () => {
    expect(recordApply({}, "a", [captured("V", dword("0"), dword("0"))], true)).toEqual({})
  })

  it("recognises a tweak that was already in place", () => {
    const same = captured("V", dword("0"), dword("0"))
    expect(changedNothing([same])).toBe(true)
    expect(changedNothing([same, captured("W", missing, dword("0"))])).toBe(false)
    expect(changedNothing([])).toBe(false)
  })

  it("keeps a shared value until the last tweak using it is undone", () => {
    let store = recordApply({}, "a", [captured("V", dword("7"), dword("0"))])
    store = recordApply(store, "b", [captured("V", dword("0"), dword("1"))])
    expect(planRestore(store, "a")[0].value).toEqual(dword("1"))
    store = recordUnapply(store, "a")
    expect(planRestore(store, "b")[0].value).toEqual(dword("7"))
  })

  it("gives a shared value back when all tweaks using it are undone together", () => {
    let store = recordApply({}, "a", [captured("V", missing, dword("1"))])
    store = recordApply(store, "b", [captured("V", dword("1"), dword("1"))])
    for (const order of [
      ["a", "b"],
      ["b", "a"],
    ]) {
      const plans = planBatchRestore(store, order)
      expect(plans[order[0]][0].value).toEqual(dword("1"))
      expect(plans[order[1]][0].value).toEqual(missing)
    }
  })

  it("matches registry names without case", () => {
    let store = recordApply({}, "a", [captured("Value", dword("7"), dword("0"))])
    store = recordApply(store, "b", [captured("value", dword("0"), dword("0"))])
    expect(Object.keys(store)).toHaveLength(1)
  })
})
