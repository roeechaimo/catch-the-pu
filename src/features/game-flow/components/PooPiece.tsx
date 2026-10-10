import type { CSSProperties } from 'react'
import type { PieceCoord } from '../store/level-config'
import { PooGlyph } from './PooGlyph'

export function pooPieceStyle(coord: { x: number; y: number }): CSSProperties {
  return {
    left: `${coord.x * 100}%`,
    top: `${coord.y * 100}%`,
  }
}

export function PooPiece({
  coord,
  pieceId,
  size = 40,
  hidden = false,
  revealIndex,
  revealStepMs = 80,
}: {
  coord: PieceCoord
  pieceId?: string
  size?: number
  hidden?: boolean
  revealIndex?: number
  revealStepMs?: number
}) {
  const revealStyle: CSSProperties =
    revealIndex !== undefined
      ? { ['--reveal-delay' as string]: `${revealIndex * revealStepMs}ms` }
      : {}

  return (
    <div
      data-testid={pieceId ? `poo-piece-${pieceId}` : 'poo-piece'}
      className={
        revealIndex !== undefined
          ? 'pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 animate-poo-reveal'
          : 'pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 transition-opacity duration-200'
      }
      style={{
        ...pooPieceStyle(coord),
        ...revealStyle,
        opacity: hidden ? 0 : 1,
      }}
    >
      <PooGlyph size={size} mood="neutral" />
    </div>
  )
}
