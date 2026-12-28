import { Link } from 'react-router-dom'
import { useDocumentTitle } from '@/lib/hooks'

export default function NotFound() {
  useDocumentTitle('Page not found · CineSuggest')
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-28 text-center sm:px-6">
      <p className="font-display text-6xl font-semibold text-amber-glow">404</p>
      <h1 className="mt-4 text-2xl font-semibold">That page rolled off the reel</h1>
      <p className="mt-3 text-sm leading-relaxed text-ink-300">
        The address you followed doesn&rsquo;t match anything in CineSuggest.
      </p>
      <Link
        to="/"
        className="mt-8 rounded-full bg-amber-glow px-6 py-3 text-sm font-semibold text-ink-950 transition hover:bg-amber-deep"
      >
        Back to discovery
      </Link>
    </div>
  )
}
