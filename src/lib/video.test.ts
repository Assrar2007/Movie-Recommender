import { describe, expect, it } from 'vitest'
import { pickTrailer } from './video'
import type { Video } from '@/types/tmdb'

const video = (overrides: Partial<Video>): Video => ({
  id: Math.random().toString(),
  key: 'abc',
  name: 'Clip',
  site: 'YouTube',
  type: 'Clip',
  official: false,
  ...overrides,
})

describe('pickTrailer', () => {
  it('prefers an official trailer over everything else', () => {
    const picked = pickTrailer([
      video({ key: 'clip', type: 'Clip' }),
      video({ key: 'teaser', type: 'Teaser', official: true }),
      video({ key: 'official', type: 'Trailer', official: true }),
      video({ key: 'fan', type: 'Trailer', official: false }),
    ])
    expect(picked?.key).toBe('official')
  })

  it('falls back to an unofficial trailer, then a teaser', () => {
    expect(pickTrailer([video({ key: 'teaser', type: 'Teaser' }), video({ key: 'fan', type: 'Trailer' })])?.key).toBe('fan')
    expect(pickTrailer([video({ key: 'clip', type: 'Clip' }), video({ key: 'teaser', type: 'Teaser' })])?.key).toBe('teaser')
  })

  it('ignores videos hosted anywhere but YouTube, which is all the player embeds', () => {
    expect(pickTrailer([video({ site: 'Vimeo', type: 'Trailer', official: true })])).toBeNull()
  })

  it('returns null when there are no videos', () => {
    expect(pickTrailer(undefined)).toBeNull()
    expect(pickTrailer([])).toBeNull()
  })
})
