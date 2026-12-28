import type { MovieSummary } from '@/types/tmdb'

/**
 * The user's personal library — watchlist, watched history and ratings.
 *
 * Everything lives in localStorage. There is no account system and no server,
 * so the data never leaves the browser it was entered in. That is a deliberate
 * trade: it keeps the app deployable as a static site with no credentials and
 * no privacy surface, at the cost of not syncing across devices.
 */

export const LIBRARY_STORAGE_KEY = 'cinesuggest.library.v1'

export interface LibraryEntry {
  id: number
  title: string
  posterPath: string | null
  releaseDate: string | null
  voteAverage: number
  genreIds: number[]
  /** Present on the watchlist. */
  inWatchlist: boolean
  /** Marked as watched. */
  watched: boolean
  /** 1–10, or null when unrated. */
  rating: number | null
  addedAt: number
  watchedAt: number | null
}

export interface LibraryState {
  version: 1
  entries: Record<string, LibraryEntry>
}

export const emptyLibrary = (): LibraryState => ({ version: 1, entries: {} })

export function loadLibrary(storage: Storage | undefined = safeStorage()): LibraryState {
  if (!storage) return emptyLibrary()
  try {
    const raw = storage.getItem(LIBRARY_STORAGE_KEY)
    if (!raw) return emptyLibrary()
    const parsed = JSON.parse(raw) as unknown
    return normalise(parsed)
  } catch {
    return emptyLibrary()
  }
}

export function saveLibrary(state: LibraryState, storage: Storage | undefined = safeStorage()): void {
  if (!storage) return
  try {
    storage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(state))
  } catch {
    /* quota exceeded or storage disabled — the in-memory state still works */
  }
}

function safeStorage(): Storage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage
  } catch {
    return undefined
  }
}

/** Defensive parse: anything unrecognised is dropped rather than thrown away wholesale. */
export function normalise(input: unknown): LibraryState {
  if (!input || typeof input !== 'object') return emptyLibrary()
  const raw = input as Partial<LibraryState>
  if (!raw.entries || typeof raw.entries !== 'object') return emptyLibrary()

  const entries: Record<string, LibraryEntry> = {}
  for (const [key, value] of Object.entries(raw.entries)) {
    const entry = value as Partial<LibraryEntry>
    const id = Number(entry?.id ?? key)
    if (!Number.isFinite(id) || !entry || typeof entry.title !== 'string') continue
    entries[String(id)] = {
      id,
      title: entry.title,
      posterPath: typeof entry.posterPath === 'string' ? entry.posterPath : null,
      releaseDate: typeof entry.releaseDate === 'string' ? entry.releaseDate : null,
      voteAverage: typeof entry.voteAverage === 'number' ? entry.voteAverage : 0,
      genreIds: Array.isArray(entry.genreIds) ? entry.genreIds.filter((g) => typeof g === 'number') : [],
      inWatchlist: entry.inWatchlist === true,
      watched: entry.watched === true,
      rating:
        typeof entry.rating === 'number' && entry.rating >= 1 && entry.rating <= 10
          ? Math.round(entry.rating)
          : null,
      addedAt: typeof entry.addedAt === 'number' ? entry.addedAt : Date.now(),
      watchedAt: typeof entry.watchedAt === 'number' ? entry.watchedAt : null,
    }
  }
  return { version: 1, entries }
}

export function entryFromMovie(movie: MovieSummary, genreIds?: number[]): LibraryEntry {
  return {
    id: movie.id,
    title: movie.title,
    posterPath: movie.poster_path,
    releaseDate: movie.release_date ?? null,
    voteAverage: movie.vote_average ?? 0,
    genreIds: genreIds ?? movie.genre_ids ?? [],
    inWatchlist: false,
    watched: false,
    rating: null,
    addedAt: Date.now(),
    watchedAt: null,
  }
}

/** Drop entries that are no longer on any list and carry no rating. */
export function prune(state: LibraryState): LibraryState {
  const entries: Record<string, LibraryEntry> = {}
  for (const [key, entry] of Object.entries(state.entries)) {
    if (entry.inWatchlist || entry.watched || entry.rating !== null) entries[key] = entry
  }
  return { version: 1, entries }
}

// ---------------------------------------------------------------------------
// Taste profile
// ---------------------------------------------------------------------------

export interface GenreAffinity {
  genreId: number
  /** Sum of weights; higher means the user watches/rates this genre more. */
  score: number
  count: number
}

/**
 * A deliberately simple, explainable signal: count the genres of the titles the
 * user rated or marked watched, weighting by their own rating.
 *
 * This is *not* a recommender model. It is used only to pick which TMDB
 * discover queries to run, and the UI says so, so nobody is told the app has
 * learned more about them than it has.
 */
export function genreAffinity(state: LibraryState): GenreAffinity[] {
  const scores = new Map<number, { score: number; count: number }>()
  for (const entry of Object.values(state.entries)) {
    if (!entry.watched && entry.rating === null && !entry.inWatchlist) continue
    // Rated: -1.0 .. +1.5 around a neutral 6. Unrated but watched/saved: mild +.
    const weight = entry.rating !== null ? (entry.rating - 6) / 2.5 : 0.4
    if (weight === 0) continue
    for (const genreId of entry.genreIds) {
      const current = scores.get(genreId) ?? { score: 0, count: 0 }
      current.score += weight
      current.count += 1
      scores.set(genreId, current)
    }
  }
  return [...scores.entries()]
    .map(([genreId, v]) => ({ genreId, ...v }))
    .sort((a, b) => b.score - a.score)
}

/** Enough signal to personalise without it being noise? */
export function hasTasteSignal(state: LibraryState): boolean {
  const rated = Object.values(state.entries).filter((e) => e.rating !== null).length
  const watched = Object.values(state.entries).filter((e) => e.watched).length
  return rated >= 3 || watched >= 5
}
