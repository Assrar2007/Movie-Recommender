import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { MovieCard } from './MovieCard'
import { PosterSkeleton } from './States'
import { ChevronLeftIcon, ChevronRightIcon } from './Icon'
import type { MovieSummary } from '@/types/tmdb'

interface RailProps {
  title: string
  subtitle?: string
  movies: MovieSummary[]
  isLoading?: boolean
  viewAllHref?: string
  priority?: boolean
}

/**
 * A horizontally scrolling shelf. It is a plain scroll container, so touch,
 * trackpad, and keyboard arrow keys all work natively; the chevrons are an
 * extra affordance for mouse users and hide when they would do nothing.
 */
export function Rail({ title, subtitle, movies, isLoading, viewAllHref, priority }: RailProps) {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ start: true, end: false })

  const measure = useCallback(() => {
    const node = scrollerRef.current
    if (!node) return
    const max = node.scrollWidth - node.clientWidth
    setEdges({ start: node.scrollLeft <= 4, end: node.scrollLeft >= max - 4 })
  }, [])

  useEffect(() => {
    measure()
    const node = scrollerRef.current
    if (!node) return
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [measure, movies.length])

  const nudge = (direction: -1 | 1) => {
    const node = scrollerRef.current
    if (!node) return
    node.scrollBy({ left: direction * Math.round(node.clientWidth * 0.85), behavior: 'smooth' })
  }

  if (!isLoading && !movies.length) return null

  return (
    <section className="relative">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-ink-100 sm:text-2xl">{title}</h2>
          {subtitle ? <p className="mt-1 text-sm text-ink-400">{subtitle}</p> : null}
        </div>
        <div className="flex items-center gap-2">
          {viewAllHref ? (
            <Link
              to={viewAllHref}
              className="rounded-full px-3 py-1.5 text-sm font-medium text-ink-300 transition hover:text-amber-glow"
            >
              View all
              <span className="sr-only"> {title}</span>
            </Link>
          ) : null}
          <div className="hidden gap-1.5 sm:flex">
            {([-1, 1] as const).map((direction) => {
              const disabled = direction === -1 ? edges.start : edges.end
              const Chevron = direction === -1 ? ChevronLeftIcon : ChevronRightIcon
              return (
                <button
                  key={direction}
                  type="button"
                  onClick={() => nudge(direction)}
                  disabled={disabled}
                  className="grid h-8 w-8 place-items-center rounded-full border border-ink-700 text-ink-300 transition hover:border-amber-glow hover:text-amber-glow disabled:cursor-default disabled:opacity-30 disabled:hover:border-ink-700 disabled:hover:text-ink-300"
                >
                  <Chevron className="h-4 w-4" />
                  <span className="sr-only">
                    Scroll {title} {direction === -1 ? 'left' : 'right'}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div
        ref={scrollerRef}
        onScroll={measure}
        className="rail -mx-1 flex gap-4 overflow-x-auto px-1 pb-2"
        tabIndex={0}
        role="group"
        aria-label={title}
      >
        {isLoading
          ? Array.from({ length: 8 }, (_, index) => (
              <div key={index} className="w-[44vw] shrink-0 sm:w-44 lg:w-48">
                <PosterSkeleton />
              </div>
            ))
          : movies.map((movie, index) => (
              <div key={movie.id} className="w-[44vw] shrink-0 sm:w-44 lg:w-48">
                <MovieCard movie={movie} priority={priority && index < 4} />
              </div>
            ))}
      </div>
    </section>
  )
}
