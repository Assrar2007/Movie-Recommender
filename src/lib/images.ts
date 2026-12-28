/**
 * TMDB image helpers.
 *
 * TMDB serves pre-rendered widths, so the right move is a `srcset` of real
 * widths plus a `sizes` hint — the browser then downloads one appropriately
 * sized file instead of a 500px poster scaled into a 180px slot.
 */

const IMAGE_ROOT = 'https://image.tmdb.org/t/p'

export const POSTER_WIDTHS = [154, 185, 342, 500, 780] as const
export const BACKDROP_WIDTHS = [300, 780, 1280] as const
export const PROFILE_WIDTHS = [45, 185, 632] as const

type Kind = 'poster' | 'backdrop' | 'profile'

const WIDTHS: Record<Kind, readonly number[]> = {
  poster: POSTER_WIDTHS,
  backdrop: BACKDROP_WIDTHS,
  profile: PROFILE_WIDTHS,
}

/** `w780` style segment, or `original` for the largest backdrop. */
function segment(kind: Kind, width: number): string {
  if (kind === 'backdrop' && width >= 1280) return 'w1280'
  if (kind === 'profile' && width >= 632) return 'h632'
  return `w${width}`
}

export function imageUrl(path: string | null | undefined, kind: Kind, width: number): string | null {
  if (!path) return null
  return `${IMAGE_ROOT}/${segment(kind, width)}${path}`
}

export function imageSrcSet(path: string | null | undefined, kind: Kind): string | undefined {
  if (!path) return undefined
  return WIDTHS[kind].map((w) => `${IMAGE_ROOT}/${segment(kind, w)}${path} ${w}w`).join(', ')
}

/** Default `src` for a given kind — a mid size, so no-srcset clients stay sane. */
export function defaultSrc(path: string | null | undefined, kind: Kind): string | null {
  const widths = WIDTHS[kind]
  return imageUrl(path, kind, widths[Math.floor(widths.length / 2)])
}

export const POSTER_ASPECT = 2 / 3
export const BACKDROP_ASPECT = 16 / 9
