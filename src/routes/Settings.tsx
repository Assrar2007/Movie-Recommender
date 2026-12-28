import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { clearUserToken, getToken, setUserToken, usingProxy } from '@/lib/tmdb'
import { useDocumentTitle } from '@/lib/hooks'
import { ExternalIcon, KeyIcon } from '@/components/Icon'

function mask(token: string): string {
  if (token.length <= 8) return '••••'
  return `${token.slice(0, 4)}${'•'.repeat(10)}${token.slice(-4)}`
}

export default function Settings() {
  useDocumentTitle('Settings · CineSuggest')
  const queryClient = useQueryClient()
  const proxy = usingProxy()
  const [token, setToken] = useState('')
  const [status, setStatus] = useState<string | null>(null)
  const current = getToken()

  const save = () => {
    setUserToken(token)
    setToken('')
    setStatus('Saved. Reloading data with the new credential…')
    void queryClient.invalidateQueries()
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-3xl font-semibold sm:text-4xl">Settings</h1>

      <section className="surface mt-8 rounded-2xl p-6">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink-800 text-amber-glow">
            <KeyIcon className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-lg font-semibold">TMDB credential</h2>
            <p className="mt-1 text-sm leading-relaxed text-ink-300">
              {proxy
                ? 'This deployment talks to TMDB through a server-side proxy, so no credential is held in your browser and nothing here needs configuring.'
                : current
                  ? `Currently using ${mask(current)}.`
                  : 'No credential is configured, so TMDB requests will fail.'}
            </p>
          </div>
        </div>

        {!proxy ? (
          <>
            <div className="mt-6">
              <label htmlFor="token" className="mb-2 block text-xs font-semibold uppercase tracking-wider text-ink-400">
                API Read Access Token or v3 API key
              </label>
              <input
                id="token"
                type="password"
                autoComplete="off"
                spellCheck={false}
                value={token}
                onChange={(event) => setToken(event.target.value)}
                placeholder="eyJhbGciOi… or a 32-character key"
                className="w-full rounded-lg border border-ink-700 bg-ink-900 px-3 py-2.5 font-mono text-sm text-ink-100 placeholder:text-ink-600 focus:border-amber-glow/60 focus:outline-none"
              />
              <p className="mt-2 text-xs leading-relaxed text-ink-500">
                Stored in this browser&rsquo;s localStorage only. It is sent directly to
                api.themoviedb.org and to nowhere else — this app has no backend of its own.
              </p>
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={save}
                disabled={!token.trim()}
                className="rounded-full bg-amber-glow px-5 py-2.5 text-sm font-semibold text-ink-950 transition hover:bg-amber-deep disabled:opacity-40"
              >
                Save credential
              </button>
              <button
                type="button"
                onClick={() => {
                  clearUserToken()
                  setStatus('Removed the credential stored in this browser.')
                  void queryClient.invalidateQueries()
                }}
                className="rounded-full border border-ink-700 px-5 py-2.5 text-sm font-medium text-ink-300 transition hover:border-ember hover:text-ember"
              >
                Remove stored credential
              </button>
              <a
                href="https://www.themoviedb.org/settings/api"
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1.5 self-center text-sm text-ink-300 hover:text-amber-glow"
              >
                Get a key from TMDB <ExternalIcon className="h-3.5 w-3.5" />
              </a>
            </div>
          </>
        ) : null}

        {status ? (
          <p role="status" className="mt-5 rounded-lg border border-ink-700 bg-ink-850 px-3 py-2 text-sm text-ink-200">
            {status}
          </p>
        ) : null}
      </section>

      <section className="surface mt-6 rounded-2xl p-6">
        <h2 className="text-lg font-semibold">Cached data</h2>
        <p className="mt-1 text-sm leading-relaxed text-ink-300">
          Responses are cached in memory for the session to keep the app quick and to stay well
          inside TMDB&rsquo;s rate limits. Clearing the cache refetches everything.
        </p>
        <button
          type="button"
          onClick={() => {
            queryClient.clear()
            setStatus('Cache cleared.')
          }}
          className="mt-4 rounded-full border border-ink-700 px-5 py-2.5 text-sm font-medium text-ink-200 transition hover:border-amber-glow hover:text-amber-glow"
        >
          Clear cached responses
        </button>
      </section>
    </div>
  )
}
