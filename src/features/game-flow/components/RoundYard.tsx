import type { ReactNode } from 'react'
import { PlayField } from './PlayField'
import { TrashCan } from './TrashCan'

export function RoundYard({ playing, count, hud, children }: {
  playing?: boolean
  count?: number
  hud?: ReactNode
  children: ReactNode
}) {
  return (
    <main className="game-panel yard-panel" data-testid={playing ? 'game-screen' : 'pre-game-screen'}>
      {hud && <div className="yard-hud">{hud}</div>}
      <PlayField className="yard-field">{children}</PlayField>
      <div className="yard-bin"><TrashCan count={count} size={85} /></div>
    </main>
  )
}
