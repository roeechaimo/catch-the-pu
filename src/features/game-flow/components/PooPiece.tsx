import type { CSSProperties } from 'react'
import type { PieceCoord } from '../store/level-config'
import { PooGlyph } from './PooGlyph'
import { DOG_DROP_STEP_MS, DOG_ENTER_MS } from './DogAnimation'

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
  onCollect,
  hidden = false,
  revealIndex,
}: {
  coord: PieceCoord
  pieceId?: string
  size?: number
  onCollect?: () => void
  hidden?: boolean
  revealIndex?: number
}) {
  const revealStyle: CSSProperties =
    revealIndex !== undefined
      ? { ['--reveal-delay' as string]: `${DOG_ENTER_MS + revealIndex * DOG_DROP_STEP_MS}ms` }
      : {}

  const position = {
    'data-testid': pieceId ? `poo-piece-${pieceId}` : 'poo-piece',
    style: { ...pooPieceStyle(coord), ...revealStyle, opacity: hidden ? 0 : 1 },
  }
  const glyph = <PooGlyph size={size} mood="neutral" />

  if (onCollect) {
    return (
      <button
        {...position}
        type="button"
        className="play-piece -translate-x-1/2 -translate-y-1/2 play-piece--collectible"
        aria-label="אסוף חתיכת קקי"
        onClick={onCollect}
      >
        {glyph}
      </button>
    )
  }

  return (
    <div {...position} className="play-piece -translate-x-1/2 -translate-y-1/2 animate-poo-reveal">
      {glyph}
    </div>
  )
}
