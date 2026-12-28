import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { MovieGrid } from '@/components/MovieGrid'
import { EmptyState } from '@/components/States'
import { Dialog } from '@/components/Dialog'
import { useLibrary } from '@/context/useLibrary'
import { useGenres } from '@/lib/queries'
import { useDocumentTitle } from '@/lib/hooks'
import type { LibraryEntry } from '@/lib/library'
import type { MovieSummary } from '@/types/tmdb'

type Tab = 'watchlist' | 'watched' | 'rated'

const TABS: { id: Tab; label: string }[] = [
  { id: 'watchlist', label: 'Watchlist' },
  { id: 'watched', label: 'Watched' },
  { id: 'rated', label: 'Rated' },
]

/** Library entries store only what a card needs; widen them back to MovieSummary. */
function toSummary(entry: LibraryEntry): MovieSummary {
  return {
    id: entry.id,
    title: entry.title,
    overview: '',
    poster_path: entry.posterPath,
    backdrop_path: null,
    release_date: entry.releaseDate,
    vote_average: entry.voteAverage,
    vote_count: 0,
    genre_ids: entry.genreIds,
  }
}

export default function Library() {
  useDocumentTitle('My library · CineSuggest')
  const library = useLibrary()
  const genres = useGenres()
  const [tab, setTab] = useState<Tab>('watchlist')
  const [confirmClear, setConfirmClear] = useState(false)
  const [importMessage, setImportMessage] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const entries = library[tab]
  const movies = useMemo(() => entries.map(toSummary), [entries])

  const stats = useMemo(() => {
    const rated = library.rated
    const average = rated.length
      ? rated.reduce((sum, entry) => sum + (entry.rating ?? 0), 0) / rated.length
      : null
    const top = library.affinity[0]
    return {
      average,
      topGenre: top ? (genres.data?.find((g) => g.id === top.genreId)?.name ?? null) : null,
    }
  }, [library.rated, library.affinity, genres.data])

  const download = () => {
    const blob = new Blob([library.exportJson()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `cinesuggest-library-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  const onImport = async (file: File) => {
    const result = library.importJson(await file.text())
    setImportMessage(
      result.ok
        ? `Imported ${result.count} ${result.count === 1 ? 'entry' : 'entries'}.`
        : result.error,
    )
  }

  return (
    <div className="mx-auto max-w-[88rem] px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="font-display text-3xl font-semibold sm:text-4xl">My library</h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-300">
            Saved on this device only — there is no account and nothing is uploaded. Export the
            file below to move it to another browser.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={download}
            disabled={!library.entries.length}
            className="rounded-full border border-ink-700 px-4 py-2 text-sm font-medium text-ink-200 transition hover:border-amber-glow hover:text-amber-glow disabled:opacity-40"
          >
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="rounded-full border border-ink-700 px-4 py-2 text-sm font-medium text-ink-200 transition hover:border-amber-glow hover:text-amber-glow"
          >
            Import
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) void onImport(file)
              event.target.value = ''
            }}
          />
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            disabled={!library.entries.length}
            className="rounded-full border border-ink-700 px-4 py-2 text-sm font-medium text-ink-300 transition hover:border-ember hover:text-ember disabled:opacity-40"
          >
            Clear all
          </button>
        </div>
      </header>

      {importMessage ? (
        <p role="status" className="mb-6 rounded-xl border border-ink-700 bg-ink-900 px-4 py-3 text-sm text-ink-200">
          {importMessage}
        </p>
      ) : null}

      {library.rated.length >= 3 ? (
        <dl className="mb-8 grid gap-4 sm:grid-cols-3">
          <Stat label="Titles tracked" value={String(library.entries.length)} />
          <Stat
            label="Average rating you give"
            value={stats.average ? `${stats.average.toFixed(1)}/10` : '—'}
          />
          <Stat label="Genre you rate highest" value={stats.topGenre ?? '—'} />
        </dl>
      ) : null}

      <div role="tablist" aria-label="Library lists" className="mb-7 flex gap-1 border-b border-ink-800">
        {TABS.map(({ id, label }) => {
          const count = library[id].length
          return (
            <button
              key={id}
              role="tab"
              id={`tab-${id}`}
              aria-selected={tab === id}
              aria-controls={`panel-${id}`}
              tabIndex={tab === id ? 0 : -1}
              onClick={() => setTab(id)}
              onKeyDown={(event) => {
                const index = TABS.findIndex((t) => t.id === tab)
                if (event.key === 'ArrowRight') setTab(TABS[(index + 1) % TABS.length].id)
                if (event.key === 'ArrowLeft') setTab(TABS[(index - 1 + TABS.length) % TABS.length].id)
              }}
              className={`-mb-px border-b-2 px-4 py-3 text-sm font-semibold transition ${
                tab === id
                  ? 'border-amber-glow text-amber-glow'
                  : 'border-transparent text-ink-400 hover:text-ink-100'
              }`}
            >
              {label}
              <span className="ml-2 text-xs font-normal text-ink-500">{count}</span>
            </button>
          )
        })}
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} tabIndex={0}>
        {movies.length ? (
          <MovieGrid movies={movies} label={`${tab} list`} />
        ) : (
          <EmptyState
            title={
              tab === 'watchlist'
                ? 'Your watchlist is empty'
                : tab === 'watched'
                  ? 'Nothing marked as watched yet'
                  : 'You haven’t rated anything yet'
            }
            body={
              tab === 'rated'
                ? 'Rate a few films and the home page starts suggesting titles in the genres you score highest.'
                : 'Use the bookmark button on any poster, or the buttons on a film’s page, to build this list.'
            }
            action={
              <Link
                to="/browse"
                className="rounded-full bg-amber-glow px-5 py-2.5 text-sm font-semibold text-ink-950 transition hover:bg-amber-deep"
              >
                Find something to watch
              </Link>
            }
          />
        )}
      </div>

      <Dialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        title="Clear your whole library?"
        widthClass="max-w-md"
      >
        <p className="text-sm leading-relaxed text-ink-200">
          This permanently removes all {library.entries.length} tracked titles — watchlist,
          watched history and ratings — from this browser. It cannot be undone, and there is no
          server copy. Export first if you want a backup.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => setConfirmClear(false)}
            className="rounded-full border border-ink-700 px-4 py-2 text-sm font-medium text-ink-200"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              library.clearAll()
              setConfirmClear(false)
              setImportMessage('Library cleared.')
            }}
            className="rounded-full bg-ember px-4 py-2 text-sm font-semibold text-ink-950"
          >
            Delete everything
          </button>
        </div>
      </Dialog>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="surface rounded-2xl px-5 py-4">
      <dt className="text-xs font-semibold uppercase tracking-wider text-ink-400">{label}</dt>
      <dd className="mt-1.5 font-display text-2xl font-semibold text-ink-100">{value}</dd>
    </div>
  )
}
