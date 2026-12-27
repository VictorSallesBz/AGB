import { describe, expect, it } from "vitest"
import { resolveTweakOutcome } from "@main/tweakOutcome"

describe("resolveTweakOutcome", () => {
  it("fails when Windows did not keep the change, even without script errors", () => {
    const outcome = resolveTweakOutcome("t", "apply", [], { t: false })
    expect(outcome.success).toBe(false)
    expect(outcome.error).toBeTruthy()
  })

  it("succeeds when the tweak is in effect although an optional step failed", () => {
    expect(resolveTweakOutcome("t", "apply", ["optional"], { t: true })).toEqual({ success: true })
  })

  it("reports the script error when the tweak is not in effect", () => {
    expect(resolveTweakOutcome("t", "apply", ["Access denied"], { t: false })).toEqual({
      success: false,
      error: "Access denied",
    })
  })

  it("lets the script errors decide when the state cannot be read", () => {
    expect(resolveTweakOutcome("t", "apply", [], {}).success).toBe(true)
    expect(resolveTweakOutcome("t", "apply", ["boom"], {}).success).toBe(false)
    expect(
      resolveTweakOutcome("debloat-windows", "apply", [], { "debloat-windows": false }).success,
    ).toBe(true)
  })

  it("accepts an undo that returned to a setting the user already had", () => {
    expect(resolveTweakOutcome("t", "unapply", [], { t: true }, true).success).toBe(true)
    expect(resolveTweakOutcome("t", "unapply", [], { t: true }, false).success).toBe(false)
  })
})
