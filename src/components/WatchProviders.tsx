import { useEffect, useState } from 'react'
import { imageUrl } from '@/lib/images'
import { ExternalIcon } from './Icon'
import type { WatchProviderRegion } from '@/types/tmdb'

const REGION_KEY = 'cinesuggest.region'

/** Best guess at the viewer's country from the browser locale. */
function defaultRegion(): string {
  try {
    const stored = localStorage.getItem(REGION_KEY)
    if (stored) return stored
  } catch {
    /* ignore */
  }
  const locale = typeof navigator !== 'undefined' ? navigator.language : 'en-US'
  const region = new Intl.Locale(locale).maximize().region
  return region ?? 'US'
}

const GROUPS: { key: keyof WatchProviderRegion; label: string }[] = [
  { key: 'flatrate', label: 'Stream' },
  { key: 'free', label: 'Free' },
  { key: 'ads', label: 'Free with ads' },
  { key: 'rent', label: 'Rent' },
  { key: 'buy', label: 'Buy' },
]

/**
 * Where-to-watch data. TMDB supplies this per country via JustWatch, and their
 * terms require the deep link to go back to the TMDB/JustWatch page rather than
 * straight to the provider, which is what `link` is.
 */
export function WatchProviders({
  results,
  movieTitle,
}: {
  results: Record<string, WatchProviderRegion> | undefined
  movieTitle: string
}) {
  const [region, setRegion] = useState(defaultRegion)

  useEffect(() => {
    try {
      localStorage.setItem(REGION_KEY, region)
    } catch {
      /* ignore */
    }
  }, [region])

  const available = Object.keys(results ?? {}).sort()
  const entry = results?.[region]

  if (!available.length) {
    return (
      <p className="text-sm text-ink-400">
        TMDB has no streaming availability listed for this title.
      </p>
    )
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label htmlFor="provider-region" className="text-xs font-semibold uppercase tracking-wider text-ink-400">
          Region
        </label>
        <select
          id="provider-region"
          value={available.includes(region) ? region : ''}
          onChange={(event) => setRegion(event.target.value)}
          className="rounded-lg border border-ink-700 bg-ink-900 px-3 py-1.5 text-sm text-ink-100 focus:border-amber-glow/60 focus:outline-none"
        >
          {!available.includes(region) ? <option value="">Select a region…</option> : null}
          {available.map((code) => (
            <option key={code} value={code}>
              {regionName(code)}
            </option>
          ))}
        </select>
      </div>

      {!entry ? (
        <p className="text-sm text-ink-400">
          Nothing listed for {regionName(region)}. Pick another region above —{' '}
          {available.length} {available.length === 1 ? 'is' : 'are'} available.
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          {GROUPS.map(({ key, label }) => {
            const providers = entry[key]
            if (!Array.isArray(providers) || !providers.length) return null
            return (
              <div key={key}>
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-400">
                  {label}
                </h4>
                <ul className="flex flex-wrap gap-2.5">
                  {providers.map((provider) => {
                    const logo = imageUrl(provider.logo_path, 'profile', 45)
                    return (
                      <li
                        key={`${key}-${provider.provider_id}`}
                        className="flex items-center gap-2 rounded-xl border border-ink-700 bg-ink-900 py-1.5 pl-1.5 pr-3"
                      >
                        {logo ? (
                          <img
                            src={logo}
                            alt=""
                            width={28}
                            height={28}
                            loading="lazy"
                            decoding="async"
                            className="h-7 w-7 rounded-lg object-cover"
                          />
                        ) : null}
                        <span className="text-sm text-ink-200">{provider.provider_name}</span>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )
          })}

          {entry.link ? (
            <a
              href={entry.link}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-amber-glow hover:underline"
            >
              Full availability for {movieTitle} on TMDB
              <ExternalIcon className="h-3.5 w-3.5" />
            </a>
          ) : null}

          <p className="text-xs text-ink-500">
            Availability data provided by JustWatch via TMDB and can lag behind the services
            themselves.
          </p>
        </div>
      )}
    </div>
  )
}

function regionName(code: string): string {
  try {
    return new Intl.DisplayNames(undefined, { type: 'region' }).of(code) ?? code
  } catch {
    return code
  }
}
