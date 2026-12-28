import { describe, expect, it } from 'vitest'
import { defaultSrc, imageSrcSet, imageUrl } from './images'

describe('imageUrl', () => {
  it('builds a sized TMDB image URL', () => {
    expect(imageUrl('/poster.jpg', 'poster', 342)).toBe(
      'https://image.tmdb.org/t/p/w342/poster.jpg',
    )
  })

  it('uses the width-capped segment for the largest backdrop', () => {
    expect(imageUrl('/bd.jpg', 'backdrop', 1280)).toBe('https://image.tmdb.org/t/p/w1280/bd.jpg')
  })

  it('uses a height segment for the largest profile, as TMDB does', () => {
    expect(imageUrl('/p.jpg', 'profile', 632)).toBe('https://image.tmdb.org/t/p/h632/p.jpg')
  })

  it('returns null when TMDB has no file for the title', () => {
    expect(imageUrl(null, 'poster', 342)).toBeNull()
    expect(imageUrl(undefined, 'poster', 342)).toBeNull()
  })
})

describe('imageSrcSet', () => {
  it('offers every poster width with matching descriptors', () => {
    const srcset = imageSrcSet('/poster.jpg', 'poster')
    expect(srcset).toContain('/w154/poster.jpg 154w')
    expect(srcset).toContain('/w780/poster.jpg 780w')
    expect(srcset?.split(', ')).toHaveLength(5)
  })

  it('is undefined when there is no artwork, so no empty srcset is emitted', () => {
    expect(imageSrcSet(null, 'poster')).toBeUndefined()
  })
})

describe('defaultSrc', () => {
  it('picks a middle width rather than the largest', () => {
    expect(defaultSrc('/poster.jpg', 'poster')).toBe('https://image.tmdb.org/t/p/w342/poster.jpg')
  })
})
