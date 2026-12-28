import { useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { SmartImage } from '@/components/SmartImage'
import { MovieGrid } from '@/components/MovieGrid'
import { ErrorState, GridSkeleton } from '@/components/States'
import { usePerson } from '@/lib/queries'
import { useDocumentTitle } from '@/lib/hooks'
import { formatDate } from '@/lib/format'
import type { MovieSummary } from '@/types/tmdb'

export default function Person() {
  const { id } = useParams<{ id: string }>()
  const { data: person, isLoading, isError, error, refetch } = usePerson(Number(id))
  useDocumentTitle(person ? `${person.name} · CineSuggest` : undefined)

  // One credit per film, most popular first — people often appear twice.
  const filmography = useMemo<MovieSummary[]>(() => {
    const credits = [...(person?.movie_credits?.cast ?? []), ...(person?.movie_credits?.crew ?? [])]
    const unique = new Map<number, MovieSummary>()
    for (const credit of credits) {
      if (!unique.has(credit.id)) unique.set(credit.id, credit)
    }
    return [...unique.values()].sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0))
  }, [person])

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[88rem] px-4 py-10 sm:px-6 lg:px-8">
        <div className="shimmer h-48 w-full rounded-2xl" />
        <div className="mt-10">
          <GridSkeleton count={12} />
        </div>
      </div>
    )
  }

  if (isError || !person) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
        <ErrorState error={error} onRetry={() => void refetch()} />
      </div>
    )
  }

  const lifespan = [formatDate(person.birthday), formatDate(person.deathday)].filter(Boolean)

  return (
    <div className="mx-auto max-w-[88rem] px-4 py-10 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-7 sm:flex-row sm:gap-9">
        <div className="w-40 shrink-0 sm:w-52">
          <SmartImage
            path={person.profile_path}
            alt={`${person.name} headshot`}
            kind="profile"
            sizes="208px"
            priority
            fallbackLabel={person.name}
            className="aspect-[2/3] w-full rounded-2xl object-cover ring-1 ring-ink-800"
          />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-3xl font-semibold sm:text-4xl">{person.name}</h1>
          <p className="mt-1.5 text-sm text-ink-400">
            {[person.known_for_department, person.place_of_birth].filter(Boolean).join(' · ')}
          </p>
          {lifespan.length ? (
            <p className="mt-1 text-sm text-ink-400">{lifespan.join(' – ')}</p>
          ) : null}
          {person.biography ? (
            <p className="mt-5 max-w-3xl whitespace-pre-line text-[0.95rem] leading-relaxed text-ink-200">
              {person.biography.length > 900
                ? `${person.biography.slice(0, 900).trimEnd()}…`
                : person.biography}
            </p>
          ) : (
            <p className="mt-5 text-sm text-ink-400">TMDB has no biography for this person.</p>
          )}
        </div>
      </header>

      <section className="mt-14" aria-labelledby="filmography-heading">
        <h2 id="filmography-heading" className="mb-5 text-xl font-semibold sm:text-2xl">
          Filmography
          <span className="ml-2 text-sm font-normal text-ink-400">
            {filmography.length} {filmography.length === 1 ? 'title' : 'titles'}
          </span>
        </h2>
        {filmography.length ? (
          <MovieGrid movies={filmography.slice(0, 60)} label={`Films featuring ${person.name}`} />
        ) : (
          <p className="text-sm text-ink-400">No movie credits listed.</p>
        )}
      </section>
    </div>
  )
}
