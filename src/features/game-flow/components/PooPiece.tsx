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
}: {
  coord: PieceCoord
  pieceId?: string
  size?: number
  hidden?: boolean
}) {
  return (
    <div
      data-testid={pieceId ? `poo-piece-${pieceId}` : 'poo-piece'}
      style={{ ...pooPieceStyle(coord), opacity: hidden ? 0 : 1 }}
      className="play-piece -translate-x-1/2 -translate-y-1/2 animate-poo-reveal"
    >
      <PooGlyph size={size} mood="neutral" />
    </div>
  )
}
