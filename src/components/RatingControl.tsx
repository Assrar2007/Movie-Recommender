import { useId } from 'react'
import { StarIcon } from './Icon'

interface RatingControlProps {
  value: number | null
  onChange: (value: number | null) => void
  label: string
}

/**
 * A 1–10 rating built from real radio inputs, so arrow keys, screen readers and
 * form semantics all work without re-implementing them.
 */
export function RatingControl({ value, onChange, label }: RatingControlProps) {
  const name = useId()

  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-400">
        {label}
      </legend>
      <div className="flex flex-wrap items-center gap-1">
        {Array.from({ length: 10 }, (_, index) => index + 1).map((score) => {
          const active = value !== null && score <= value
          return (
            <label
              key={score}
              className="group relative cursor-pointer"
              title={`${score} out of 10`}
            >
              <input
                type="radio"
                name={name}
                value={score}
                checked={value === score}
                onChange={() => onChange(score)}
                className="peer sr-only"
              />
              <span className="sr-only">Rate {score} out of 10</span>
              <StarIcon
                aria-hidden="true"
                strokeWidth={active ? 0 : 1.5}
                className={`h-6 w-6 rounded transition peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-amber-glow ${
                  active ? 'fill-amber-glow text-amber-glow' : 'text-ink-600 hover:text-ink-400'
                }`}
              />
            </label>
          )
        })}

        {value !== null ? (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="ml-2 rounded-full px-2.5 py-1 text-xs font-medium text-ink-400 transition hover:bg-ink-800 hover:text-ink-100"
          >
            Clear
            <span className="sr-only"> your rating</span>
          </button>
        ) : null}
      </div>
      <p className="mt-2 text-xs text-ink-400" aria-live="polite">
        {value !== null ? `You rated this ${value}/10.` : 'Not rated yet.'}
      </p>
    </fieldset>
  )
}
