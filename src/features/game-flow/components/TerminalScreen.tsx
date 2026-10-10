import type { ReactNode } from 'react'

export interface TerminalButton {
  readonly testId: string
  readonly label: string
  readonly onClick: () => void
}

export function TerminalScreen({
  title,
  titleTestId,
  mood,
  buttons,
  children,
}: {
  title: string
  titleTestId: string
  mood: 'happy' | 'sad'
  buttons: readonly [TerminalButton, TerminalButton]
  children?: ReactNode
}) {
  return (
    <main
      data-testid="terminal-screen"
      className="flex h-dvh flex-col items-center justify-center gap-8 p-6"
    >
      <h1
        data-testid={titleTestId}
        className="text-4xl font-extrabold text-stone-800"
      >
        {title}
      </h1>

      <div data-testid="terminal-buttons" className="flex flex-col gap-3 sm:flex-row">
        {buttons.map((button) => (
          <button
            key={button.testId}
            type="button"
            data-testid={button.testId}
            onClick={button.onClick}
            aria-label={button.label}
            className="min-h-11 min-w-11 cursor-pointer rounded-2xl bg-amber-600 px-8 py-3 text-lg font-bold text-white transition hover:bg-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
          >
            {button.label}
          </button>
        ))}
      </div>

      {children}
    </main>
  )
}
