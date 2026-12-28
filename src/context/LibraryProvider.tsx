import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { LibraryContext } from './LibraryContext'
import type { LibraryContextValue } from './LibraryContext'
import {
  emptyLibrary,
  entryFromMovie,
  genreAffinity,
  hasTasteSignal,
  loadLibrary,
  normalise,
  prune,
  saveLibrary,
  LIBRARY_STORAGE_KEY,
  type LibraryEntry,
  type LibraryState,
} from '@/lib/library'
import type { MovieSummary } from '@/types/tmdb'

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<LibraryState>(() => loadLibrary())

  useEffect(() => {
    saveLibrary(state)
  }, [state])

  // Keep multiple tabs of the app consistent.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== LIBRARY_STORAGE_KEY) return
      setState(event.newValue ? normalise(JSON.parse(event.newValue)) : emptyLibrary())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const upsert = useCallback(
    (movie: MovieSummary, genreIds: number[] | undefined, patch: Partial<LibraryEntry>) => {
      setState((previous) => {
        const key = String(movie.id)
        const base = previous.entries[key] ?? entryFromMovie(movie, genreIds)
        const merged: LibraryEntry = {
          ...base,
          // Refresh the cached display fields; TMDB data can change.
          title: movie.title || base.title,
          posterPath: movie.poster_path ?? base.posterPath,
          releaseDate: movie.release_date ?? base.releaseDate,
          voteAverage: movie.vote_average ?? base.voteAverage,
          genreIds: genreIds ?? movie.genre_ids ?? base.genreIds,
          ...patch,
        }
        return prune({ version: 1, entries: { ...previous.entries, [key]: merged } })
      })
    },
    [],
  )

  const toggleWatchlist = useCallback<LibraryContextValue['toggleWatchlist']>(
    (movie, genreIds) => {
      const next = !state.entries[String(movie.id)]?.inWatchlist
      upsert(movie, genreIds, { inWatchlist: next })
      return next
    },
    [state.entries, upsert],
  )

  const toggleWatched = useCallback<LibraryContextValue['toggleWatched']>(
    (movie, genreIds) => {
      const current = state.entries[String(movie.id)]
      const next = !current?.watched
      upsert(movie, genreIds, {
        watched: next,
        watchedAt: next ? Date.now() : null,
        // Watching something takes it off the "to watch" list.
        inWatchlist: next ? false : (current?.inWatchlist ?? false),
      })
      return next
    },
    [state.entries, upsert],
  )

  const setRating = useCallback<LibraryContextValue['setRating']>(
    (movie, rating, genreIds) => {
      const current = state.entries[String(movie.id)]
      upsert(movie, genreIds, {
        rating,
        // Rating something implies you have seen it.
        watched: rating !== null ? true : (current?.watched ?? false),
        watchedAt: rating !== null ? (current?.watchedAt ?? Date.now()) : (current?.watchedAt ?? null),
        inWatchlist: rating !== null ? false : (current?.inWatchlist ?? false),
      })
    },
    [state.entries, upsert],
  )

  const remove = useCallback((id: number) => {
    setState((previous) => {
      const entries = { ...previous.entries }
      delete entries[String(id)]
      return { version: 1, entries }
    })
  }, [])

  const clearAll = useCallback(() => setState(emptyLibrary()), [])

  const importJson = useCallback<LibraryContextValue['importJson']>((json) => {
    try {
      const incoming = normalise(JSON.parse(json))
      const count = Object.keys(incoming.entries).length
      if (!count) return { ok: false, error: 'That file contains no library entries.' }
      setState((previous) => prune({ version: 1, entries: { ...previous.entries, ...incoming.entries } }))
      return { ok: true, count }
    } catch {
      return { ok: false, error: 'That file is not valid CineSuggest library JSON.' }
    }
  }, [])

  const exportJson = useCallback(() => JSON.stringify(state, null, 2), [state])

  const value = useMemo<LibraryContextValue>(() => {
    const entries = Object.values(state.entries)
    return {
      state,
      entries,
      watchlist: entries.filter((e) => e.inWatchlist).sort((a, b) => b.addedAt - a.addedAt),
      watched: entries.filter((e) => e.watched).sort((a, b) => (b.watchedAt ?? 0) - (a.watchedAt ?? 0)),
      rated: entries.filter((e) => e.rating !== null).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0)),
      get: (id: number) => state.entries[String(id)],
      toggleWatchlist,
      toggleWatched,
      setRating,
      remove,
      clearAll,
      importJson,
      exportJson,
      affinity: genreAffinity(state),
      personalisable: hasTasteSignal(state),
    }
  }, [state, toggleWatchlist, toggleWatched, setRating, remove, clearAll, importJson, exportJson])

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>
}
