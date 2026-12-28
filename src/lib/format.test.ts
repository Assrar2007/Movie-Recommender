import { describe, expect, it } from 'vitest'
import {
  formatCompact,
  formatCurrency,
  formatRating,
  formatRuntime,
  pickCertification,
  releaseYear,
} from './format'

describe('releaseYear', () => {
  it('extracts the year from a TMDB date', () => {
    expect(releaseYear('1999-03-30')).toBe('1999')
  })

  it('falls back for missing or malformed dates', () => {
    expect(releaseYear(null)).toBe('—')
    expect(releaseYear('')).toBe('—')
    expect(releaseYear('not-a-date')).toBe('—')
  })
})

describe('formatRuntime', () => {
  it('splits minutes into hours and minutes', () => {
    expect(formatRuntime(136)).toBe('2h 16m')
  })

  it('omits the minutes part on a whole hour', () => {
    expect(formatRuntime(120)).toBe('2h')
  })

  it('handles sub-hour runtimes', () => {
    expect(formatRuntime(44)).toBe('44m')
  })

  it('returns null when TMDB has no runtime', () => {
    expect(formatRuntime(null)).toBeNull()
    expect(formatRuntime(0)).toBeNull()
  })
})

describe('formatRating', () => {
  it('shows one decimal place', () => {
    expect(formatRating(8.237)).toBe('8.2')
  })

  it('treats an unrated title as having no rating', () => {
    expect(formatRating(0)).toBeNull()
    expect(formatRating(undefined)).toBeNull()
  })
})

describe('formatCurrency and formatCompact', () => {
  it('returns null for zero, which TMDB uses to mean "unknown"', () => {
    expect(formatCurrency(0)).toBeNull()
    expect(formatCompact(0)).toBeNull()
  })

  it('formats large values without throwing', () => {
    expect(formatCurrency(463_517_383)).toMatch(/\d/)
    expect(formatCompact(24_000)).toMatch(/\d/)
  })
})

describe('pickCertification', () => {
  const results = [
    { iso_3166_1: 'GB', release_dates: [{ certification: '15' }] },
    { iso_3166_1: 'US', release_dates: [{ certification: 'R' }] },
  ]

  it('prefers the requested country', () => {
    expect(pickCertification(results, 'US')).toBe('R')
    expect(pickCertification(results, 'GB')).toBe('15')
  })

  it('falls back to any country that has one', () => {
    expect(pickCertification(results, 'DE')).toBe('15')
  })

  it('skips blank certifications', () => {
    expect(
      pickCertification([{ iso_3166_1: 'US', release_dates: [{ certification: '  ' }] }]),
    ).toBeNull()
  })

  it('returns null when there is nothing to pick', () => {
    expect(pickCertification(undefined)).toBeNull()
    expect(pickCertification([])).toBeNull()
  })
})
