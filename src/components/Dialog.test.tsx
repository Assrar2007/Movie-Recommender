import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Dialog } from './Dialog'

function open(onClose = vi.fn()) {
  render(
    <Dialog open onClose={onClose} title="Confirm something">
      <button type="button">First</button>
      <button type="button">Last</button>
    </Dialog>,
  )
  return onClose
}

describe('Dialog', () => {
  it('renders nothing while closed', () => {
    render(
      <Dialog open={false} onClose={vi.fn()} title="Hidden">
        <p>body</p>
      </Dialog>,
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('exposes itself as a labelled modal dialog', () => {
    open()
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true')
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Confirm something')
  })

  it('moves focus into the dialog on open', () => {
    open()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /close dialog/i }))
  })

  it('closes on Escape', async () => {
    const onClose = open()
    await userEvent.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('traps Tab inside the dialog', async () => {
    const user = userEvent.setup()
    open()
    const close = screen.getByRole('button', { name: /close dialog/i })
    const last = screen.getByRole('button', { name: 'Last' })

    last.focus()
    await user.tab()
    expect(document.activeElement).toBe(close)

    await user.tab({ shift: true })
    expect(document.activeElement).toBe(last)
  })

  it('locks background scrolling while open and restores it after', () => {
    const { unmount } = render(
      <Dialog open onClose={vi.fn()} title="X">
        <button type="button">ok</button>
      </Dialog>,
    )
    expect(document.body.style.overflow).toBe('hidden')
    unmount()
    expect(document.body.style.overflow).not.toBe('hidden')
  })
})
