import type { ReactNode } from 'react'
import type { Screen } from '../machine/events'
import { useGameFlow } from '../store/game-flow-context'

export function ScreenGate({
  allowed,
  children,
}: {
  allowed: readonly Screen[]
  children: ReactNode
}) {
  const screen = useGameFlow((state) => state.screen)

  if (!allowed.includes(screen)) return null

  return <div className={screen === 'postLevel' ? undefined : 'animate-fade-in'}>{children}</div>
}
