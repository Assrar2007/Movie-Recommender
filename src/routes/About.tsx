import { AttributionNotice, TmdbLogo } from '@/components/Attribution'
import { ExternalIcon } from '@/components/Icon'
import { useDocumentTitle } from '@/lib/hooks'

export default function About() {
  useDocumentTitle('About & credits · CineSuggest')
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-3xl font-semibold sm:text-4xl">About &amp; credits</h1>

      <section className="surface mt-8 rounded-2xl p-6">
        <h2 className="text-lg font-semibold">Data source</h2>
        <a
          href="https://www.themoviedb.org/"
          target="_blank"
          rel="noreferrer noopener"
          className="mt-4 inline-flex items-center gap-2 text-ink-100"
        >
          <TmdbLogo className="h-6 w-auto" />
          <ExternalIcon className="h-3.5 w-3.5 text-ink-400" />
        </a>
        <AttributionNotice className="mt-4 text-sm" />
        <p className="mt-3 text-sm leading-relaxed text-ink-300">
          Every title, synopsis, rating, poster, backdrop and cast credit in CineSuggest comes
          from The Movie Database. Streaming availability is supplied to TMDB by JustWatch.
          CineSuggest is an independent, non-commercial project and has no affiliation with
          TMDB, JustWatch, or any streaming service.
        </p>
      </section>

      <section className="surface mt-6 rounded-2xl p-6">
        <h2 className="text-lg font-semibold">How the suggestions work</h2>
        <p className="mt-3 text-sm leading-relaxed text-ink-300">
          There are two kinds, and neither is a machine-learned recommender:
        </p>
        <ul className="mt-4 flex list-disc flex-col gap-3 pl-5 text-sm leading-relaxed text-ink-300">
          <li>
            <strong className="text-ink-100">On a film&rsquo;s page</strong> — &ldquo;If you
            liked this&rdquo; and &ldquo;Similar titles&rdquo; come straight from TMDB&rsquo;s
            own recommendation and similarity endpoints.
          </li>
          <li>
            <strong className="text-ink-100">&ldquo;Picked for you&rdquo;</strong> — counts the
            genres of the films you rated or marked watched, weights them by the score you gave,
            and asks TMDB for well-reviewed titles in your top one or two genres. That is the
            whole algorithm. It needs at least three ratings or five watched titles before it
            appears, and it only ever reads data stored in this browser.
          </li>
        </ul>
      </section>

      <section className="surface mt-6 rounded-2xl p-6">
        <h2 className="text-lg font-semibold">Your data</h2>
        <p className="mt-3 text-sm leading-relaxed text-ink-300">
          CineSuggest has no backend, no account system and no analytics. Your watchlist,
          watched history and ratings live in this browser&rsquo;s localStorage, and you can
          export or delete them at any time from the library page. The only network requests the
          app makes are to TMDB&rsquo;s API and image CDN — plus YouTube, but only once you press
          play on a trailer.
        </p>
      </section>
    </div>
  )
}
