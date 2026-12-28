import { describe, expect, it } from 'vitest'
import {
  emptyLibrary,
  entryFromMovie,
  genreAffinity,
  hasTasteSignal,
  normalise,
  prune,
  type LibraryEntry,
  type LibraryState,
} from './library'

const entry = (overrides: Partial<LibraryEntry> = {}): LibraryEntry => ({
  id: 1,
  title: 'A film',
  posterPath: null,
  releaseDate: '2001-01-01',
  voteAverage: 7,
  genreIds: [18],
  inWatchlist: false,
  watched: false,
  rating: null,
  addedAt: 1,
  watchedAt: null,
  ...overrides,
})

const state = (...entries: LibraryEntry[]): LibraryState => ({
  version: 1,
  entries: Object.fromEntries(entries.map((e) => [String(e.id), e])),
})

describe('normalise', () => {
  it('rejects anything that is not a library object', () => {
    expect(normalise(null)).toEqual(emptyLibrary())
    expect(normalise('nope')).toEqual(emptyLibrary())
    expect(normalise({ version: 1 })).toEqual(emptyLibrary())
  })

  it('drops malformed entries but keeps the valid ones', () => {
    const result = normalise({
      version: 1,
      entries: {
        '1': { id: 1, title: 'Keeper' },
        '2': { id: 2 },
        '3': 'garbage',
      },
    })
    expect(Object.keys(result.entries)).toEqual(['1'])
    expect(result.entries['1'].title).toBe('Keeper')
  })

  it('clamps out-of-range ratings instead of trusting the file', () => {
    const result = normalise({ version: 1, entries: { '1': { id: 1, title: 'X', rating: 99 } } })
    expect(result.entries['1'].rating).toBeNull()
  })

  it('coerces booleans so a truthy string cannot fake a watchlist flag', () => {
    const result = normalise({
      version: 1,
      entries: { '1': { id: 1, title: 'X', inWatchlist: 'yes', watched: 1 } },
    })
    expect(result.entries['1'].inWatchlist).toBe(false)
    expect(result.entries['1'].watched).toBe(false)
  })
})

describe('prune', () => {
  it('removes entries that are on no list and carry no rating', () => {
    const result = prune(state(entry({ id: 1 }), entry({ id: 2, inWatchlist: true })))
    expect(Object.keys(result.entries)).toEqual(['2'])
  })

  it('keeps a rated entry even once it is off every list', () => {
    const result = prune(state(entry({ id: 1, rating: 9 })))
    expect(Object.keys(result.entries)).toEqual(['1'])
  })
})

describe('entryFromMovie', () => {
  it('starts an entry off every list and unrated', () => {
    const created = entryFromMovie({
      id: 7,
      title: 'Seven',
      overview: '',
      poster_path: '/p.jpg',
      backdrop_path: null,
      release_date: '1995-09-22',
      vote_average: 8.4,
      vote_count: 100,
      genre_ids: [80],
    })
    expect(created).toMatchObject({
      id: 7,
      inWatchlist: false,
      watched: false,
      rating: null,
      genreIds: [80],
    })
  })
})

describe('genreAffinity', () => {
  it('ranks a generously rated genre above a poorly rated one', () => {
    const result = genreAffinity(
      state(
        entry({ id: 1, genreIds: [27], rating: 9, watched: true }),
        entry({ id: 2, genreIds: [27], rating: 8, watched: true }),
        entry({ id: 3, genreIds: [35], rating: 3, watched: true }),
      ),
    )
    expect(result[0].genreId).toBe(27)
    expect(result[0].count).toBe(2)
    expect(result[result.length - 1].genreId).toBe(35)
    expect(result[result.length - 1].score).toBeLessThan(0)
  })

  it('treats a neutral 6 as carrying no signal', () => {
    expect(genreAffinity(state(entry({ genreIds: [18], rating: 6, watched: true })))).toEqual([])
  })

  it('ignores entries the user has never engaged with', () => {
    expect(genreAffinity(state(entry({ genreIds: [18] })))).toEqual([])
  })
})

describe('hasTasteSignal', () => {
  it('needs three ratings or five watched titles', () => {
    expect(hasTasteSignal(state(entry({ id: 1, rating: 8 }), entry({ id: 2, rating: 7 })))).toBe(false)
    expect(
      hasTasteSignal(state(entry({ id: 1, rating: 8 }), entry({ id: 2, rating: 7 }), entry({ id: 3, rating: 9 }))),
    ).toBe(true)
    expect(
      hasTasteSignal(
        state(...[1, 2, 3, 4, 5].map((id) => entry({ id, watched: true }))),
      ),
    ).toBe(true)
  })
})
