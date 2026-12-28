import type {
  Credits,
  ImageConfiguration,
  Language,
  MovieDetails,
  MovieSummary,
  Paginated,
  PersonDetails,
  Genre,
  DiscoverFilters,
} from '@/types/tmdb'

const TMDB_API_ROOT = 'https://api.themoviedb.org/3'
const STORAGE_KEY = 'cinesuggest.tmdb-token'

/** Credential supplied at build time. Inlined into the bundle by Vite. */
const BUILD_TOKEN: string = (import.meta.env.VITE_TMDB_TOKEN ?? '').trim()
/** Proxy base URL. When set, no credential is needed in the browser at all. */
const PROXY_URL: string = (import.meta.env.VITE_TMDB_PROXY_URL ?? '').trim().replace(/\/+$/, '')

export type TmdbErrorKind =
  | 'offline'
  | 'unauthorized'
  | 'rate-limited'
  | 'not-found'
  | 'network'
  | 'server'
  | 'unknown'

export class TmdbError extends Error {
  readonly kind: TmdbErrorKind
  readonly status?: number

  constructor(kind: TmdbErrorKind, message: string, status?: number) {
    super(message)
    this.name = 'TmdbError'
    this.kind = kind
    this.status = status
  }

  /** Retrying only helps for transient conditions. */
  get retryable(): boolean {
    return this.kind === 'rate-limited' || this.kind === 'server' || this.kind === 'network'
  }
}

// ---------------------------------------------------------------------------
// Credentials
// ---------------------------------------------------------------------------

let runtimeToken: string | null = null

function readStoredToken(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

/**
 * The credential actually in use, if any. Proxy mode needs none.
 *
 * Precedence: a key the user entered in this browser beats the build-time one,
 * so a visitor can always substitute their own without rebuilding the site.
 */
export function getToken(): string | null {
  if (PROXY_URL) return null
  // `null` means "not read from storage yet"; `''` means "nothing stored".
  if (runtimeToken === null) runtimeToken = readStoredToken() ?? ''
  return runtimeToken || BUILD_TOKEN || null
}

export function setUserToken(token: string): void {
  const trimmed = token.trim()
  runtimeToken = trimmed
  try {
    if (trimmed) window.localStorage.setItem(STORAGE_KEY, trimmed)
    else window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    /* storage unavailable (private mode) — the in-memory value still works */
  }
}

export function clearUserToken(): void {
  runtimeToken = ''
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    /* ignore */
  }
}

/** True when the app has a way to reach TMDB (proxy, build-time key, or user key). */
export function isConfigured(): boolean {
  return Boolean(PROXY_URL) || Boolean(getToken())
}

export function usingProxy(): boolean {
  return Boolean(PROXY_URL)
}

/** v4 Read Access Tokens are JWTs; v3 keys are 32-char hex strings. */
function isBearerToken(token: string): boolean {
  return token.startsWith('eyJ') && token.split('.').length === 3
}

// ---------------------------------------------------------------------------
// Request plumbing
// ---------------------------------------------------------------------------

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** In-flight requests, keyed by URL, so concurrent callers share one fetch. */
const inflight = new Map<string, Promise<unknown>>()

function buildUrl(path: string, params: Record<string, string | number | undefined>): string {
  const base = PROXY_URL ? `${PROXY_URL}${path}` : `${TMDB_API_ROOT}${path}`
  const url = new URL(base)
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '') continue
    url.searchParams.set(key, String(value))
  }
  const token = getToken()
  if (token && !isBearerToken(token)) url.searchParams.set('api_key', token)
  return url.toString()
}

function classify(status: number): TmdbErrorKind {
  if (status === 401 || status === 403) return 'unauthorized'
  if (status === 404) return 'not-found'
  if (status === 429) return 'rate-limited'
  if (status >= 500) return 'server'
  return 'unknown'
}

const MESSAGES: Record<TmdbErrorKind, string> = {
  offline: 'You appear to be offline.',
  unauthorized: 'TMDB rejected the API credential.',
  'rate-limited': 'TMDB is rate limiting requests. Please wait a moment.',
  'not-found': 'That title could not be found on TMDB.',
  network: 'The request to TMDB could not be completed.',
  server: 'TMDB is having trouble right now.',
  unknown: 'Something went wrong talking to TMDB.',
}

interface RequestOptions {
  signal?: AbortSignal
  /** Number of retries for transient failures. */
  retries?: number
}

async function request<T>(
  path: string,
  params: Record<string, string | number | undefined> = {},
  options: RequestOptions = {},
): Promise<T> {
  if (!PROXY_URL && !getToken()) {
    throw new TmdbError('unauthorized', 'No TMDB credential is configured.')
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new TmdbError('offline', MESSAGES.offline)
  }

  const url = buildUrl(path, params)
  const cacheKey = `${url}`
  const existing = inflight.get(cacheKey)
  if (existing) return existing as Promise<T>

  const run = (async () => {
    const token = getToken()
    const headers: Record<string, string> = { accept: 'application/json' }
    if (token && isBearerToken(token)) headers.Authorization = `Bearer ${token}`

    const maxRetries = options.retries ?? 2
    let lastError: TmdbError = new TmdbError('unknown', MESSAGES.unknown)

    for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
      let response: Response
      try {
        response = await fetch(url, { headers, signal: options.signal })
      } catch (error) {
        if (options.signal?.aborted) throw error
        lastError = new TmdbError('network', MESSAGES.network)
        if (attempt === maxRetries) throw lastError
        await sleep(2 ** attempt * 400)
        continue
      }

      if (response.ok) return (await response.json()) as T

      const kind = classify(response.status)
      lastError = new TmdbError(kind, MESSAGES[kind], response.status)
      if (!lastError.retryable || attempt === maxRetries) throw lastError

      // Honour Retry-After on 429, otherwise exponential backoff.
      const retryAfter = Number(response.headers.get('retry-after'))
      const delay = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 2 ** attempt * 600
      await sleep(Math.min(delay, 8000))
    }

    throw lastError
  })()

  inflight.set(cacheKey, run)
  try {
    return await run
  } finally {
    inflight.delete(cacheKey)
  }
}

/** Escape hatch used by tests. */
export const __request = request

// ---------------------------------------------------------------------------
// Endpoints
// ---------------------------------------------------------------------------

export type ListCategory = 'popular' | 'top_rated' | 'now_playing' | 'upcoming'

export const tmdb = {
  list(category: ListCategory, page = 1, signal?: AbortSignal) {
    return request<Paginated<MovieSummary>>(`/movie/${category}`, { page }, { signal })
  },

  trending(window: 'day' | 'week' = 'week', page = 1, signal?: AbortSignal) {
    return request<Paginated<MovieSummary>>(`/trending/movie/${window}`, { page }, { signal })
  },

  search(query: string, page = 1, signal?: AbortSignal) {
    return request<Paginated<MovieSummary>>(
      '/search/movie',
      { query, page, include_adult: 'false' },
      { signal },
    )
  },

  details(id: number, signal?: AbortSignal) {
    return request<MovieDetails>(
      `/movie/${id}`,
      {
        append_to_response: 'credits,videos,recommendations,similar,watch/providers,release_dates',
      },
      { signal },
    )
  },

  credits(id: number, signal?: AbortSignal) {
    return request<Credits>(`/movie/${id}/credits`, {}, { signal })
  },

  recommendations(id: number, page = 1, signal?: AbortSignal) {
    return request<Paginated<MovieSummary>>(`/movie/${id}/recommendations`, { page }, { signal })
  },

  genres(signal?: AbortSignal) {
    return request<{ genres: Genre[] }>('/genre/movie/list', {}, { signal })
  },

  languages(signal?: AbortSignal) {
    return request<Language[]>('/configuration/languages', {}, { signal })
  },

  configuration(signal?: AbortSignal) {
    return request<ImageConfiguration>('/configuration', {}, { signal })
  },

  person(id: number, signal?: AbortSignal) {
    return request<PersonDetails>(
      `/person/${id}`,
      { append_to_response: 'movie_credits' },
      { signal },
    )
  },

  discover(filters: DiscoverFilters, page = 1, signal?: AbortSignal) {
    return request<Paginated<MovieSummary>>('/discover/movie', discoverParams(filters, page), {
      signal,
    })
  },
}

/** Translate the app's filter model into TMDB /discover/movie query parameters. */
export function discoverParams(
  filters: DiscoverFilters,
  page = 1,
): Record<string, string | number | undefined> {
  const params: Record<string, string | number | undefined> = {
    page,
    include_adult: 'false',
    include_video: 'false',
    sort_by: filters.sortBy || 'popularity.desc',
  }
  if (filters.genres.length) params.with_genres = filters.genres.join(',')
  if (filters.yearFrom) params['primary_release_date.gte'] = `${filters.yearFrom}-01-01`
  if (filters.yearTo) params['primary_release_date.lte'] = `${filters.yearTo}-12-31`
  if (filters.minRating) params['vote_average.gte'] = filters.minRating
  if (filters.runtimeMax) params['with_runtime.lte'] = filters.runtimeMax
  if (filters.language) params.with_original_language = filters.language

  // A rating floor without a vote floor surfaces titles with a handful of votes,
  // which makes the results look broken. Default to a sane minimum.
  const minVotes = filters.minVotes ?? (filters.minRating ? 100 : undefined)
  if (minVotes) params['vote_count.gte'] = minVotes

  return params
}
