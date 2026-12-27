import type { Tweak } from "@/types/index"

/**
 * Retired tweaks can no longer be applied. They are only listed while active, so that whoever
 * applied one in an older version can still undo it.
 */
export function listedTweaks(tweaks: Tweak[], isActive: (name: string) => boolean): Tweak[] {
  return tweaks.filter((tweak) => !tweak.retired || isActive(tweak.name))
}
