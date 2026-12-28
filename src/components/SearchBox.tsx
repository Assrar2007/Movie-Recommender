import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useDebounced, useOutsideClick } from '@/lib/hooks'
import { useSearch, flattenPages } from '@/lib/queries'
import { SearchIcon, CloseIcon } from './Icon'
import { SmartImage } from './SmartImage'
import { releaseYear } from '@/lib/format'

/**
 * Header search, implemented as a WAI-ARIA combobox: the input keeps focus and
 * announces the active option via aria-activedescendant, arrow keys move
 * through suggestions, Enter opens one, and Escape closes the list.
 */
export function SearchBox({ compact = false }: { compact?: boolean }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [value, setValue] = useState('')
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)
  const listboxId = useId()
  const debounced = useDebounced(value.trim(), 280)

  const close = useCallback(() => {
    setOpen(false)
    setActiveIndex(-1)
  }, [])
  const containerRef = useOutsideClick<HTMLDivElement>(close)

  const { data, isFetching } = useSearch(debounced, debounced.length >= 2)
  const suggestions = flattenPages(data).slice(0, 7)

  // Derived during render rather than in an effect: a new query means no option
  // is highlighted yet, and a route change means the list is stale and should
  // not hang over the page the user just moved to.
  const [lastQuery, setLastQuery] = useState(debounced)
  if (lastQuery !== debounced) {
    setLastQuery(debounced)
    setActiveIndex(-1)
  }

  const [lastRoute, setLastRoute] = useState(location.key)
  if (lastRoute !== location.key) {
    setLastRoute(location.key)
    setOpen(false)
    setActiveIndex(-1)
  }

  // Cmd/Ctrl-K focuses search from anywhere.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        inputRef.current?.focus()
        inputRef.current?.select()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const submit = (query: string) => {
    close()
    inputRef.current?.blur()
    navigate(`/search?q=${encodeURIComponent(query)}`)
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      close()
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      const picked = activeIndex >= 0 ? suggestions[activeIndex] : undefined
      if (picked) {
        close()
        navigate(`/movie/${picked.id}`)
      } else if (value.trim()) {
        submit(value.trim())
      }
      return
    }
    if (!suggestions.length) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setOpen(true)
      setActiveIndex((index) => (index + 1) % suggestions.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setOpen(true)
      setActiveIndex((index) => (index <= 0 ? suggestions.length - 1 : index - 1))
    }
  }

  const expanded = open && suggestions.length > 0

  return (
    <div ref={containerRef} className={`relative ${compact ? 'w-full' : 'w-full max-w-md'}`}>
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault()
          if (value.trim()) submit(value.trim())
        }}
      >
        <label htmlFor="site-search" className="sr-only">
          Search movies
        </label>
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input
            ref={inputRef}
            id="site-search"
            type="search"
            role="combobox"
            autoComplete="off"
            aria-expanded={expanded}
            aria-controls={listboxId}
            aria-autocomplete="list"
            aria-activedescendant={
              expanded && activeIndex >= 0 ? `${listboxId}-option-${activeIndex}` : undefined
            }
            placeholder="Search movies…"
            value={value}
            onChange={(event) => {
              setValue(event.target.value)
              setOpen(true)
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={onKeyDown}
            className="w-full rounded-full border border-ink-700 bg-ink-900/80 py-2.5 pl-10 pr-20 text-sm text-ink-100 placeholder:text-ink-500 transition focus:border-amber-glow/60 focus:bg-ink-900 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {value ? (
            <button
              type="button"
              onClick={() => {
                setValue('')
                close()
                inputRef.current?.focus()
              }}
              className="absolute right-12 top-1/2 -translate-y-1/2 rounded-full p-1 text-ink-400 transition hover:text-ink-100"
            >
              <CloseIcon className="h-4 w-4" />
              <span className="sr-only">Clear search</span>
            </button>
          ) : null}
          <kbd
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-ink-700 px-1.5 py-0.5 font-sans text-[10px] text-ink-500 sm:block"
          >
            ⌘K
          </kbd>
        </div>
      </form>

      <p className="sr-only" aria-live="polite">
        {debounced.length >= 2 && !isFetching
          ? `${suggestions.length} suggestion${suggestions.length === 1 ? '' : 's'} available`
          : ''}
      </p>

      {expanded ? (
        <ul
          id={listboxId}
          role="listbox"
          aria-label="Movie suggestions"
          className="surface absolute left-0 right-0 top-full z-50 mt-2 max-h-96 overflow-y-auto rounded-xl py-1.5 shadow-[0_24px_60px_-24px_rgb(0_0_0/0.9)]"
        >
          {suggestions.map((movie, index) => (
            <li
              key={movie.id}
              id={`${listboxId}-option-${index}`}
              role="option"
              aria-selected={index === activeIndex}
              onMouseEnter={() => setActiveIndex(index)}
              onMouseDown={(event) => {
                event.preventDefault()
                close()
                navigate(`/movie/${movie.id}`)
              }}
              className={`flex cursor-pointer items-center gap-3 px-3 py-2 ${
                index === activeIndex ? 'bg-ink-800' : ''
              }`}
            >
              <SmartImage
                path={movie.poster_path}
                alt=""
                kind="poster"
                sizes="40px"
                className="h-14 w-10 shrink-0 rounded object-cover"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-ink-100">
                  {movie.title}
                </span>
                <span className="block text-xs text-ink-400">
                  {releaseYear(movie.release_date)}
                  {movie.vote_average > 0 ? ` · ★ ${movie.vote_average.toFixed(1)}` : ''}
                </span>
              </span>
            </li>
          ))}
          <li
            role="option"
            aria-selected={false}
            onMouseDown={(event) => {
              event.preventDefault()
              submit(value.trim())
            }}
            className="mt-1 cursor-pointer border-t border-ink-800 px-3 py-2.5 text-sm font-medium text-amber-glow"
          >
            See all results for “{value.trim()}”
          </li>
        </ul>
      ) : null}
    </div>
  )
}
