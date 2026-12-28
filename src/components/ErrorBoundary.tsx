import { Component, type ErrorInfo, type ReactNode } from 'react'

interface State {
  error: Error | null
}

/**
 * Last line of defence: a rendering bug should cost the user the page they were
 * on, not leave them staring at a blank white document.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('CineSuggest crashed while rendering:', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="surface max-w-lg rounded-2xl p-8 text-center">
          <h1 className="text-xl font-semibold">CineSuggest hit an unexpected error</h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-300">
            Reloading usually clears it. Your watchlist and ratings are stored separately and are
            unaffected.
          </p>
          <pre className="mt-5 max-h-32 overflow-auto rounded-lg bg-ink-950 p-3 text-left text-xs text-ink-400">
            {this.state.error.message}
          </pre>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 rounded-full bg-amber-glow px-6 py-3 text-sm font-semibold text-ink-950"
          >
            Reload the app
          </button>
        </div>
      </div>
    )
  }
}
