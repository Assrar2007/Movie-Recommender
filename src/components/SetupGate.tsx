import { useState, type ReactNode } from 'react'
import { isConfigured, setUserToken } from '@/lib/tmdb'
import { AttributionNotice, TmdbLogo } from './Attribution'
import { ExternalIcon, FilmIcon } from './Icon'

/**
 * Nothing in this app works without a TMDB credential, so rather than letting
 * every panel fail separately we ask for one up front — and explain exactly
 * where it is stored, because asking a stranger for an API key deserves that.
 */
export function SetupGate({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(() => isConfigured())
  const [token, setToken] = useState('')

  if (ready) return <>{children}</>

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-16">
      <div className="surface w-full max-w-xl rounded-3xl p-7 sm:p-10">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-amber-glow to-ember text-ink-950">
          <FilmIcon className="h-6 w-6" strokeWidth={2} />
        </span>

        <h1 className="mt-6 font-display text-2xl font-semibold sm:text-3xl">
          Connect CineSuggest to TMDB
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-300">
          This build has no API credential compiled in, so it needs one from you. A free TMDB
          account gives you an <strong className="text-ink-100">API Read Access Token</strong> in
          a couple of minutes.
        </p>

        <form
          className="mt-7"
          onSubmit={(event) => {
            event.preventDefault()
            if (!token.trim()) return
            setUserToken(token)
            setReady(true)
          }}
        >
          <label htmlFor="setup-token" className="mb-2 block text-xs font-semibold uppercase tracking-wider text-ink-400">
            API Read Access Token or v3 API key
          </label>
          <input
            id="setup-token"
            type="password"
            autoComplete="off"
            spellCheck={false}
            value={token}
            onChange={(event) => setToken(event.target.value)}
            placeholder="eyJhbGciOi… or a 32-character key"
            className="w-full rounded-lg border border-ink-700 bg-ink-900 px-3 py-2.5 font-mono text-sm text-ink-100 placeholder:text-ink-600 focus:border-amber-glow/60 focus:outline-none"
          />
          <p className="mt-2 text-xs leading-relaxed text-ink-500">
            Kept in this browser&rsquo;s localStorage and sent only to api.themoviedb.org.
            CineSuggest has no server to send it to.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <button
              type="submit"
              disabled={!token.trim()}
              className="rounded-full bg-amber-glow px-6 py-3 text-sm font-semibold text-ink-950 transition hover:bg-amber-deep disabled:opacity-40"
            >
              Start browsing
            </button>
            <a
              href="https://www.themoviedb.org/settings/api"
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1.5 text-sm text-ink-300 hover:text-amber-glow"
            >
              Get a free key <ExternalIcon className="h-3.5 w-3.5" />
            </a>
          </div>
        </form>

        <div className="mt-9 border-t border-ink-800 pt-6">
          <TmdbLogo className="h-4 w-auto" />
          <AttributionNotice className="mt-3" />
        </div>
      </div>
    </div>
  )
}
