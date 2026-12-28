import { createContext } from 'react'
import type { GenreAffinity, LibraryEntry, LibraryState } from '@/lib/library'
import type { MovieSummary } from '@/types/tmdb'

export interface LibraryContextValue {
  state: LibraryState
  entries: LibraryEntry[]
  watchlist: LibraryEntry[]
  watched: LibraryEntry[]
  rated: LibraryEntry[]
  get(id: number): LibraryEntry | undefined
  toggleWatchlist(movie: MovieSummary, genreIds?: number[]): boolean
  toggleWatched(movie: MovieSummary, genreIds?: number[]): boolean
  setRating(movie: MovieSummary, rating: number | null, genreIds?: number[]): void
  remove(id: number): void
  clearAll(): void
  importJson(json: string): { ok: true; count: number } | { ok: false; error: string }
  exportJson(): string
  affinity: GenreAffinity[]
  personalisable: boolean
}

export const LibraryContext = createContext<LibraryContextValue | null>(null)
