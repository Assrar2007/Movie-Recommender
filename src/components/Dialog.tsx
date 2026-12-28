import { useCallback, useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { CloseIcon } from './Icon'

interface DialogProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  /** Visually hide the title but keep it for screen readers. */
  hideTitle?: boolean
  widthClass?: string
}

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'

/**
 * A modal dialog that behaves: focus moves in on open and back on close, Tab is
 * trapped inside, Escape dismisses, and the page behind it does not scroll.
 */
export function Dialog({
  open,
  onClose,
  title,
  children,
  hideTitle = false,
  widthClass = 'max-w-2xl',
}: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const restoreRef = useRef<HTMLElement | null>(null)
  const titleId = useId()

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onClose()
        return
      }
      if (event.key !== 'Tab' || !panelRef.current) return
      // Note: `offsetParent` is not a usable visibility test here — the panel
      // sits inside a `position: fixed` overlay, where it is null for every
      // descendant. Hidden subtrees are excluded explicitly instead.
      const nodes = [...panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (node) => !node.hidden && !node.closest('[hidden], [aria-hidden="true"]'),
      )
      if (!nodes.length) return
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    },
    [onClose],
  )

  useEffect(() => {
    if (!open) return
    restoreRef.current = document.activeElement as HTMLElement | null
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', handleKeyDown, true)

    const focusTarget =
      panelRef.current?.querySelector<HTMLElement>(FOCUSABLE) ?? panelRef.current ?? null
    focusTarget?.focus()

    return () => {
      document.removeEventListener('keydown', handleKeyDown, true)
      document.body.style.overflow = overflow
      restoreRef.current?.focus?.()
    }
  }, [open, handleKeyDown])

  if (!open) return null

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink-950/85 p-4 backdrop-blur-sm sm:items-center"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`surface animate-rise relative w-full ${widthClass} rounded-2xl shadow-[0_30px_80px_-30px_rgb(0_0_0/0.95)]`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-ink-800 px-5 py-4">
          <h2
            id={titleId}
            className={hideTitle ? 'sr-only' : 'text-lg font-semibold text-ink-100'}
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="-m-1 rounded-lg p-1 text-ink-400 transition hover:bg-ink-800 hover:text-ink-100"
          >
            <CloseIcon className="h-5 w-5" />
            <span className="sr-only">Close dialog</span>
          </button>
        </div>
        <div className="px-5 py-5">{children}</div>
      </div>
    </div>,
    document.body,
  )
}
