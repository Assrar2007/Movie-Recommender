import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  TmdbError,
  clearUserToken,
  discoverParams,
  getToken,
  isConfigured,
  setUserToken,
  tmdb,
} from './tmdb'

function jsonResponse(body: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
    ...init,
  })
}

describe('discoverParams', () => {
  it('maps the filter model onto TMDB query parameters', () => {
    const params = discoverParams(
      {
        genres: [28, 878],
        yearFrom: 1990,
        yearTo: 1999,
        minRating: 7.5,
        runtimeMax: 120,
        language: 'ja',
        sortBy: 'vote_average.desc',
      },
      3,
    )
    expect(params).toMatchObject({
      page: 3,
      with_genres: '28,878',
      'primary_release_date.gte': '1990-01-01',
      'primary_release_date.lte': '1999-12-31',
      'vote_average.gte': 7.5,
      'with_runtime.lte': 120,
      with_original_language: 'ja',
      sort_by: 'vote_average.desc',
      include_adult: 'false',
    })
  })

  it('adds a vote floor alongside a rating floor, so one 10/10 vote cannot win', () => {
    expect(discoverParams({ genres: [], minRating: 8, sortBy: 'popularity.desc' })).toMatchObject({
      'vote_count.gte': 100,
    })
  })

  it('does not impose a vote floor when no rating floor is set', () => {
    expect(discoverParams({ genres: [], sortBy: 'popularity.desc' })['vote_count.gte']).toBeUndefined()
  })

  it('omits empty filters rather than sending blank parameters', () => {
    const params = discoverParams({ genres: [], sortBy: 'popularity.desc' })
    expect(params.with_genres).toBeUndefined()
    expect(params.with_original_language).toBeUndefined()
  })
})

describe('request', () => {
  beforeEach(() => {
    clearUserToken()
    setUserToken('0123456789abcdef0123456789abcdef')
  })

  it('sends a v3 key as a query parameter', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ results: [] }))
    vi.stubGlobal('fetch', fetchMock)

    await tmdb.list('popular', 2)

    const url = new URL(fetchMock.mock.calls[0][0] as string)
    expect(url.pathname).toBe('/3/movie/popular')
    expect(url.searchParams.get('api_key')).toBe('0123456789abcdef0123456789abcdef')
    expect(url.searchParams.get('page')).toBe('2')
    expect((fetchMock.mock.calls[0][1] as RequestInit).headers).not.toHaveProperty('Authorization')
  })

  it('sends a v4 read access token as a bearer header instead', async () => {
    setUserToken('eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiJ4In0.signature')
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ results: [] }))
    vi.stubGlobal('fetch', fetchMock)

    await tmdb.list('popular')

    const url = new URL(fetchMock.mock.calls[0][0] as string)
    expect(url.searchParams.get('api_key')).toBeNull()
    expect((fetchMock.mock.calls[0][1] as RequestInit).headers).toMatchObject({
      Authorization: 'Bearer eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiJ4In0.signature',
    })
  })

  it('requests the extra detail blocks in one round trip', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ id: 603 }))
    vi.stubGlobal('fetch', fetchMock)

    await tmdb.details(603)

    const append = new URL(fetchMock.mock.calls[0][0] as string).searchParams.get(
      'append_to_response',
    )
    expect(append).toContain('credits')
    expect(append).toContain('videos')
    expect(append).toContain('watch/providers')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('de-duplicates identical concurrent requests into one fetch', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ results: [] }))
    vi.stubGlobal('fetch', fetchMock)

    await Promise.all([tmdb.list('popular'), tmdb.list('popular'), tmdb.list('popular')])

    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('surfaces a rejected credential as a non-retryable error without retrying', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({}, { status: 401 }))
    vi.stubGlobal('fetch', fetchMock)

    const error = await tmdb.list('popular').catch((e: unknown) => e)
    expect(error).toBeInstanceOf(TmdbError)
    expect((error as TmdbError).kind).toBe('unauthorized')
    expect((error as TmdbError).retryable).toBe(false)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('classifies a missing title as not-found', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({}, { status: 404 })))
    const error = await tmdb.details(1).catch((e: unknown) => e)
    expect((error as TmdbError).kind).toBe('not-found')
  })

  it('retries a rate-limited request and succeeds on the retry', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({}, { status: 429, headers: { 'retry-after': '0' } }),
      )
      .mockResolvedValueOnce(jsonResponse({ results: [{ id: 1 }] }))
    vi.stubGlobal('fetch', fetchMock)

    const data = await tmdb.search('matrix')
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(data.results).toHaveLength(1)
  })

  it('refuses to call TMDB at all when no credential is configured', async () => {
    clearUserToken()
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    const error = await tmdb.list('popular').catch((e: unknown) => e)
    expect((error as TmdbError).kind).toBe('unauthorized')
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('credential precedence', () => {
  it('keeps returning the credential on every call, not just the first', () => {
    clearUserToken()
    setUserToken('0123456789abcdef0123456789abcdef')
    expect(getToken()).toBe('0123456789abcdef0123456789abcdef')
    expect(getToken()).toBe('0123456789abcdef0123456789abcdef')
    expect(isConfigured()).toBe(true)
  })

  it('reports no credential once the stored one is removed', () => {
    setUserToken('0123456789abcdef0123456789abcdef')
    clearUserToken()
    expect(getToken()).toBeNull()
    expect(isConfigured()).toBe(false)
  })

  it('persists the credential so the next visit does not have to ask again', () => {
    setUserToken('0123456789abcdef0123456789abcdef')
    expect(localStorage.getItem('cinesuggest.tmdb-token')).toBe(
      '0123456789abcdef0123456789abcdef',
    )
    clearUserToken()
    expect(localStorage.getItem('cinesuggest.tmdb-token')).toBeNull()
  })
})
