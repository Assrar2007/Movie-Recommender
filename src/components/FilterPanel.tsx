import { useGenres, useLanguages } from '@/lib/queries'
import { SORT_OPTIONS } from '@/lib/sortOptions'
import type { DiscoverFilters } from '@/types/tmdb'

const CURRENT_YEAR = new Date().getFullYear()

interface FilterPanelProps {
  filters: DiscoverFilters
  onChange: (next: Partial<DiscoverFilters>) => void
  onReset: () => void
  /** Sorting is unavailable when browsing a curated TMDB list. */
  sortDisabled?: boolean
}

const FIELD =
  'w-full rounded-lg border border-ink-700 bg-ink-900 px-3 py-2 text-sm text-ink-100 focus:border-amber-glow/60 focus:outline-none'

export function FilterPanel({ filters, onChange, onReset, sortDisabled }: FilterPanelProps) {
  const genres = useGenres()
  const languages = useLanguages()

  const toggleGenre = (id: number) => {
    const next = filters.genres.includes(id)
      ? filters.genres.filter((g) => g !== id)
      : [...filters.genres, id]
    onChange({ genres: next })
  }

  return (
    <div className="flex flex-col gap-7">
      <fieldset>
        <legend className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-400">
          Genres
        </legend>
        {genres.isLoading ? (
          <div className="flex flex-wrap gap-2" aria-hidden="true">
            {Array.from({ length: 10 }, (_, i) => (
              <span key={i} className="shimmer h-8 w-20 rounded-full" />
            ))}
          </div>
        ) : genres.isError ? (
          <p className="text-sm text-ink-400">Genre list unavailable right now.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {genres.data?.map((genre) => {
              const active = filters.genres.includes(genre.id)
              return (
                <li key={genre.id}>
                  <button
                    type="button"
                    onClick={() => toggleGenre(genre.id)}
                    aria-pressed={active}
                    className={`rounded-full border px-3.5 py-1.5 text-sm transition ${
                      active
                        ? 'border-amber-glow bg-amber-glow/15 text-amber-glow'
                        : 'border-ink-700 text-ink-300 hover:border-ink-500 hover:text-ink-100'
                    }`}
                  >
                    {genre.name}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="filter-year-from" className="mb-2 block text-xs font-semibold uppercase tracking-wider text-ink-400">
            Released from
          </label>
          <input
            id="filter-year-from"
            type="number"
            inputMode="numeric"
            min={1874}
            max={CURRENT_YEAR + 5}
            placeholder="Any"
            value={filters.yearFrom ?? ''}
            onChange={(e) => onChange({ yearFrom: e.target.value ? Number(e.target.value) : undefined })}
            className={FIELD}
          />
        </div>
        <div>
          <label htmlFor="filter-year-to" className="mb-2 block text-xs font-semibold uppercase tracking-wider text-ink-400">
            Released up to
          </label>
          <input
            id="filter-year-to"
            type="number"
            inputMode="numeric"
            min={1874}
            max={CURRENT_YEAR + 5}
            placeholder="Any"
            value={filters.yearTo ?? ''}
            onChange={(e) => onChange({ yearTo: e.target.value ? Number(e.target.value) : undefined })}
            className={FIELD}
          />
        </div>
      </div>

      <div>
        <label htmlFor="filter-rating" className="mb-2 block text-xs font-semibold uppercase tracking-wider text-ink-400">
          Minimum TMDB rating
          <span className="ml-2 font-normal normal-case tracking-normal text-amber-glow">
            {filters.minRating ? `${filters.minRating.toFixed(1)}+` : 'Any'}
          </span>
        </label>
        <input
          id="filter-rating"
          type="range"
          min={0}
          max={9}
          step={0.5}
          value={filters.minRating ?? 0}
          onChange={(e) => onChange({ minRating: Number(e.target.value) || undefined })}
          className="w-full accent-[var(--color-amber-glow)]"
        />
        {filters.minRating ? (
          <p className="mt-1.5 text-xs text-ink-500">
            Also requiring at least {(filters.minVotes ?? 100).toLocaleString()} votes, so
            obscure titles with a single perfect score don&rsquo;t dominate.
          </p>
        ) : null}
      </div>

      <div>
        <label htmlFor="filter-runtime" className="mb-2 block text-xs font-semibold uppercase tracking-wider text-ink-400">
          Maximum runtime
          <span className="ml-2 font-normal normal-case tracking-normal text-amber-glow">
            {filters.runtimeMax ? `${filters.runtimeMax} min` : 'Any'}
          </span>
        </label>
        <input
          id="filter-runtime"
          type="range"
          min={0}
          max={240}
          step={15}
          value={filters.runtimeMax ?? 0}
          onChange={(e) => onChange({ runtimeMax: Number(e.target.value) || undefined })}
          className="w-full accent-[var(--color-amber-glow)]"
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="filter-language" className="mb-2 block text-xs font-semibold uppercase tracking-wider text-ink-400">
            Original language
          </label>
          <select
            id="filter-language"
            value={filters.language ?? ''}
            onChange={(e) => onChange({ language: e.target.value || undefined })}
            className={FIELD}
          >
            <option value="">Any language</option>
            {languages.data?.map((language) => (
              <option key={language.iso_639_1} value={language.iso_639_1}>
                {language.english_name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="filter-sort" className="mb-2 block text-xs font-semibold uppercase tracking-wider text-ink-400">
            Sort by
          </label>
          <select
            id="filter-sort"
            value={filters.sortBy}
            onChange={(e) => onChange({ sortBy: e.target.value })}
            disabled={sortDisabled}
            className={`${FIELD} disabled:opacity-50`}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {sortDisabled ? (
            <p className="mt-1.5 text-xs text-ink-500">
              TMDB&rsquo;s curated lists come in a fixed order.
            </p>
          ) : null}
        </div>
      </div>

      <button
        type="button"
        onClick={onReset}
        className="self-start rounded-full border border-ink-700 px-4 py-2 text-sm font-medium text-ink-300 transition hover:border-ember hover:text-ember"
      >
        Reset all filters
      </button>
    </div>
  )
}
