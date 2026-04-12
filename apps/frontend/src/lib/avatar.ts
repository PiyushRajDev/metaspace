import { createAvatar } from '@dicebear/core'
import { adventurer } from '@dicebear/collection'

/**
 * Returns a data URI for a DiceBear adventurer avatar.
 * Deterministic: same seed always returns the same image.
 */
export function getAvatarDataUri(seed: string): string {
  const svg = createAvatar(adventurer, { seed, size: 64 }).toString()
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}
