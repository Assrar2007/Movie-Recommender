import { describe, expect, it } from 'vitest'
import { countActiveFilters, filtersFromParams, paramsFromFilters } from './filterParams'
import type { DiscoverFilters } from '@/types/tmdb'

describe('filtersFromParams', () => {
  it('defaults to an unfiltered, popularity-sorted view', () => {
    expect(filtersFromParams(new URLSearchParams())).toEqual({
      genres: [],
      yearFrom: undefined,
      yearTo: undefined,
      minRating: undefined,
      minVotes: undefined,
      runtimeMax: undefined,
      language: undefined,
      sortBy: 'popularity.desc',
    })
  })

  it('parses a comma-separated genre list', () => {
    expect(filtersFromParams(new URLSearchParams('genres=28,878')).genres).toEqual([28, 878])
  })

  it('discards junk rather than passing it to TMDB', () => {
    const filters = filtersFromParams(new URLSearchParams('genres=abc,-5&from=notayear&rating=0'))
    expect(filters.genres).toEqual([])
    expect(filters.yearFrom).toBeUndefined()
    expect(filters.minRating).toBeUndefined()
  })
})

describe('paramsFromFilters', () => {
  const filters: DiscoverFilters = {
    genres: [28, 12],
    yearFrom: 1990,
    yearTo: 1999,
    minRating: 7,
    runtimeMax: 120,
    language: 'ja',
    sortBy: 'vote_average.desc',
  }

  it('round-trips through the URL unchanged', () => {
    expect(filtersFromParams(paramsFromFilters(filters))).toMatchObject(filters)
  })

  it('leaves the default sort out of the URL', () => {
    expect(paramsFromFilters({ genres: [], sortBy: 'popularity.desc' }).toString()).toBe('')
  })

  it('merges extra parameters such as the curated list key', () => {
    expect(paramsFromFilters({ genres: [], sortBy: 'popularity.desc' }, { list: 'upcoming' }).get('list')).toBe(
      'upcoming',
    )
  })
})

describe('countActiveFilters', () => {
  it('counts each dimension once, ignoring sort', () => {
    expect(countActiveFilters({ genres: [], sortBy: 'vote_average.desc' })).toBe(0)
    expect(countActiveFilters({ genres: [1, 2, 3], minRating: 7, sortBy: 'popularity.desc' })).toBe(2)
  })
})
