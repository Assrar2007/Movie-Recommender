import { useEffect, useRef } from 'react'

interface LoadMoreProps {
  hasNextPage: boolean
  isFetchingNextPage: boolean
  fetchNextPage: () => void
  /** How many pages auto-load on scroll before a click is required. */
  autoPages?: number
  loadedPages: number
  totalResults?: number
  loadedCount: number
}

/**
 * Infinite scroll with an escape hatch.
 *
 * The sentinel *is* the button, so keyboard and screen-reader users have a real
 * control rather than an invisible trigger. After `autoPages` automatic loads
 * the observer stands down, otherwise the footer becomes unreachable and the
 * user can never stop fetching.
 */
export function LoadMore({
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
  autoPages = 4,
  loadedPages,
  totalResults,
  loadedCount,
}: LoadMoreProps) {
  const ref = useRef<HTMLButtonElement>(null)
  const autoEnabled = loadedPages < autoPages

  useEffect(() => {
    const node = ref.current
    if (!node || !hasNextPage || !autoEnabled) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !isFetchingNextPage) fetchNextPage()
      },
      { rootMargin: '600px 0px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [hasNextPage, autoEnabled, isFetchingNextPage, fetchNextPage])

  return (
    <div className="mt-10 flex flex-col items-center gap-3">
      <p aria-live="polite" className="text-xs text-ink-400">
        Showing {loadedCount.toLocaleString()}
        {typeof totalResults === 'number' && totalResults > 0
          ? ` of ${Math.min(totalResults, 10000).toLocaleString()}${totalResults > 10000 ? '+' : ''}`
          : ''}{' '}
        {loadedCount === 1 ? 'title' : 'titles'}
      </p>

      {hasNextPage ? (
        <button
          ref={ref}
          type="button"
          onClick={() => fetchNextPage()}
          disabled={isFetchingNextPage}
          className="inline-flex items-center gap-2 rounded-full border border-ink-700 bg-ink-900 px-6 py-2.5 text-sm font-semibold text-ink-100 transition hover:border-amber-glow hover:text-amber-glow disabled:opacity-60"
        >
          {isFetchingNextPage ? (
            <>
              <span
                className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-ink-500 border-t-amber-glow"
                aria-hidden="true"
              />
              Loading more…
            </>
          ) : (
            'Load more'
          )}
        </button>
      ) : (
        <p className="text-xs text-ink-500">That&rsquo;s everything TMDB has for this view.</p>
      )}
    </div>
  )
}
