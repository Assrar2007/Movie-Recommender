import type { DiscoverFilters } from '@/types/tmdb'

export const DEFAULT_FILTERS: DiscoverFilters = {
  genres: [],
  sortBy: 'popularity.desc',
}

/**
 * Filters live in the URL, so a filtered view can be bookmarked, shared and
 * restored by the back button instead of vanishing on reload.
 */
export function filtersFromParams(params: URLSearchParams): DiscoverFilters {
  const number = (key: string) => {
    const raw = params.get(key)
    if (!raw) return undefined
    const value = Number(raw)
    return Number.isFinite(value) && value > 0 ? value : undefined
  }

  return {
    genres: (params.get('genres') ?? '')
      .split(',')
      .map(Number)
      .filter((id) => Number.isFinite(id) && id > 0),
    yearFrom: number('from'),
    yearTo: number('to'),
    minRating: number('rating'),
    minVotes: number('votes'),
    runtimeMax: number('runtime'),
    language: params.get('lang') || undefined,
    sortBy: params.get('sort') || DEFAULT_FILTERS.sortBy,
  }
}

export function paramsFromFilters(filters: DiscoverFilters, extra?: Record<string, string>) {
  const params = new URLSearchParams()
  if (filters.genres.length) params.set('genres', filters.genres.join(','))
  if (filters.yearFrom) params.set('from', String(filters.yearFrom))
  if (filters.yearTo) params.set('to', String(filters.yearTo))
  if (filters.minRating) params.set('rating', String(filters.minRating))
  if (filters.minVotes) params.set('votes', String(filters.minVotes))
  if (filters.runtimeMax) params.set('runtime', String(filters.runtimeMax))
  if (filters.language) params.set('lang', filters.language)
  if (filters.sortBy && filters.sortBy !== DEFAULT_FILTERS.sortBy) params.set('sort', filters.sortBy)
  for (const [key, value] of Object.entries(extra ?? {})) {
    if (value) params.set(key, value)
  }
  return params
}

export function countActiveFilters(filters: DiscoverFilters): number {
  return (
    (filters.genres.length ? 1 : 0) +
    (filters.yearFrom ? 1 : 0) +
    (filters.yearTo ? 1 : 0) +
    (filters.minRating ? 1 : 0) +
    (filters.runtimeMax ? 1 : 0) +
    (filters.language ? 1 : 0)
  )
}
