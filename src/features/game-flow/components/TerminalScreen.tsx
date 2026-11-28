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
      className="game-panel terminal-panel"
      data-mood={mood}
    >
      <h1
        data-testid={titleTestId}
        className="game-title"
      >
        {title}
      </h1>

      {children}

      <div data-testid="terminal-buttons" className="terminal-buttons">
        {buttons.map((button) => (
          <button
            key={button.testId}
            type="button"
            data-testid={button.testId}
            onClick={button.onClick}
            aria-label={button.label}
            className="game-button"
          >
            {button.label}
          </button>
        ))}
      </div>
    </main>
  )
}
