import type { TweakMode } from "@main/tweakRunner"

export interface TweakOutcome {
  success: boolean
  error?: string
  /** The tweak worked, but an optional step (such as reinstalling an app) did not. */
  warning?: string
  /** The user closed the tweak's own dialog: nothing changed and nothing went wrong. */
  cancelled?: boolean
}

/** Thrown by interactive tweak scripts when the user cancels. */
export const CANCELLED_MARKER = "AGB_CANCELLED"

/** Tweaks whose real state cannot be read back from Windows. */
export const UNVERIFIABLE_TWEAKS = ["optimize-nvidia-settings", "debloat-windows"]

/**
 * What Windows reports afterwards matters more than whether the script complained:
 *  - a tweak that is in effect is a success even if an optional step failed;
 *  - a tweak that is not in effect is a failure even if the script stayed quiet.
 */
export function resolveTweakOutcome(
  name: string,
  mode: TweakMode,
  errors: string[],
  detected: Record<string, boolean>,
  restoredOwnValues = false,
): TweakOutcome {
  const message = errors.slice(0, 3).join("; ")
  const verifiable = name in detected && !UNVERIFIABLE_TWEAKS.includes(name)

  if (!verifiable) return errors.length > 0 ? { success: false, error: message } : { success: true }

  if (detected[name] === (mode === "apply")) return { success: true }

  // The user may already have had this configured before AGB: giving that back is correct.
  if (mode === "unapply" && restoredOwnValues && errors.length === 0) return { success: true }

  return {
    success: false,
    error: message || "Windows did not keep the change (it may need administrator rights)",
  }
}
