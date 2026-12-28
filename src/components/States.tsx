import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { TmdbError } from '@/lib/tmdb'
import { AlertIcon, FilmIcon, KeyIcon, OfflineIcon, SearchIcon } from './Icon'

export function PosterSkeleton() {
  return (
    <div className="overflow-hidden rounded-[var(--radius-card)]">
      <div className="shimmer aspect-[2/3] w-full rounded-[var(--radius-card)]" />
      <div className="shimmer mt-2 h-3.5 w-4/5 rounded" />
      <div className="shimmer mt-1.5 h-3 w-2/5 rounded" />
    </div>
  )
}

export function GridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <ul
      className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
      aria-hidden="true"
    >
      {Array.from({ length: count }, (_, index) => (
        <li key={index}>
          <PosterSkeleton />
        </li>
      ))}
    </ul>
  )
}

interface MessageProps {
  icon: ReactNode
  title: string
  body?: ReactNode
  action?: ReactNode
  tone?: 'neutral' | 'danger'
}

function Message({ icon, title, body, action, tone = 'neutral' }: MessageProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl border px-6 py-14 text-center ${
        tone === 'danger'
          ? 'border-ember/30 bg-ember/5'
          : 'border-ink-800 bg-ink-900/60'
      }`}
    >
      <div
        className={`mb-4 grid h-12 w-12 place-items-center rounded-full ${
          tone === 'danger' ? 'bg-ember/15 text-ember' : 'bg-ink-800 text-ink-300'
        }`}
      >
        {icon}
      </div>
      <h3 className="text-lg font-semibold text-ink-100">{title}</h3>
      {body ? <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-300">{body}</p> : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  )
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string
  body?: ReactNode
  action?: ReactNode
}) {
  return <Message icon={<FilmIcon className="h-6 w-6" />} title={title} body={body} action={action} />
}

export function NoResults({ query, action }: { query: string; action?: ReactNode }) {
  return (
    <Message
      icon={<SearchIcon className="h-6 w-6" />}
      title={`No matches for “${query}”`}
      body="Try a shorter phrase, check the spelling, or search the original-language title."
      action={action}
    />
  )
}

const BUTTON =
  'inline-flex items-center gap-2 rounded-full bg-amber-glow px-5 py-2.5 text-sm font-semibold text-ink-950 transition hover:bg-amber-deep'

/**
 * Renders the right message for the failure that actually happened, rather than
 * one catch-all "something went wrong".
 */
export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const retry = onRetry ? (
    <button type="button" onClick={onRetry} className={BUTTON}>
      Try again
    </button>
  ) : undefined

  if (error instanceof TmdbError) {
    switch (error.kind) {
      case 'offline':
        return (
          <Message
            icon={<OfflineIcon className="h-6 w-6" />}
            title="You're offline"
            body="CineSuggest needs a connection to reach TMDB. Anything already loaded stays available, and your watchlist is stored on this device."
            action={retry}
          />
        )
      case 'unauthorized':
        return (
          <Message
            tone="danger"
            icon={<KeyIcon className="h-6 w-6" />}
            title="TMDB rejected the API credential"
            body="The configured key is missing, expired, or not valid for this request."
            action={
              <Link to="/settings" className={BUTTON}>
                Open settings
              </Link>
            }
          />
        )
      case 'rate-limited':
        return (
          <Message
            tone="danger"
            icon={<AlertIcon className="h-6 w-6" />}
            title="Too many requests"
            body="TMDB is rate limiting this key. Wait a few seconds before trying again — requests are already retried automatically with backoff."
            action={retry}
          />
        )
      case 'not-found':
        return (
          <Message
            icon={<SearchIcon className="h-6 w-6" />}
            title="Not found on TMDB"
            body="This title may have been removed or merged into another entry."
            action={
              <Link to="/" className={BUTTON}>
                Back to discovery
              </Link>
            }
          />
        )
      default:
        return (
          <Message
            tone="danger"
            icon={<AlertIcon className="h-6 w-6" />}
            title="TMDB is having trouble"
            body={error.message}
            action={retry}
          />
        )
    }
  }

  return (
    <Message
      tone="danger"
      icon={<AlertIcon className="h-6 w-6" />}
      title="Something went wrong"
      body={error instanceof Error ? error.message : 'An unexpected error occurred.'}
      action={retry}
    />
  )
}
