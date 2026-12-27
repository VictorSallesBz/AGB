import type { Tweak } from "@/types/index"

/** A set of tweaks to turn on and off together, such as a profile. */
export interface TweakPlan {
  title: string
  apply: string[]
  revert: string[]
  /** Left out on this computer. */
  skipped?: string[]
}

export interface TweakOutcome {
  success: boolean
  cancelled?: boolean
  error?: string
  warning?: string
}

export interface PlanResult {
  applied: string[]
  reverted: string[]
  failed: { name: string; error: string }[]
  warnings: string[]
}

export function summarize(
  apply: Record<string, TweakOutcome>,
  revert: Record<string, TweakOutcome>,
): PlanResult {
  const succeeded = (outcomes: Record<string, TweakOutcome>): string[] =>
    Object.keys(outcomes).filter((name) => outcomes[name].success)
  return {
    applied: succeeded(apply),
    reverted: succeeded(revert),
    failed: [...Object.entries(revert), ...Object.entries(apply)]
      .filter(([, outcome]) => !outcome.success && !outcome.cancelled)
      .map(([name, outcome]) => ({ name, error: outcome.error ?? "" })),
    warnings: [...Object.values(revert), ...Object.values(apply)].flatMap(
      ({ warning }) => warning ?? [],
    ),
  }
}

/**
 * Differences between what is on and what is wanted. Only what AGB itself turned on is reverted:
 * something the user had already configured before is not AGB's to undo.
 */
export function planFor(
  title: string,
  wanted: string[],
  active: string[],
  appliedByAgb: string[],
  tweaks: Tweak[],
  scope?: Set<string>,
): TweakPlan {
  const known = new Map(tweaks.map((tweak) => [tweak.name, tweak]))
  return {
    title,
    apply: [...new Set(wanted)].filter((name) => known.has(name) && !active.includes(name)),
    revert: active.filter(
      (name) =>
        !wanted.includes(name) &&
        appliedByAgb.includes(name) &&
        (!scope || scope.has(name)) &&
        known.has(name) &&
        known.get(name)!.reversible !== false,
    ),
  }
}

export const needsRestart = (names: string[], tweaks: Tweak[]): boolean =>
  tweaks.some((tweak) => tweak.restart && names.includes(tweak.name))
