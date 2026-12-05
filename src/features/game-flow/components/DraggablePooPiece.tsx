import { useRef, useState, type PointerEvent, type RefObject } from 'react'
import type { PieceCoord } from '../store/level-config'
import { PooGlyph } from './PooGlyph'
import { pooPieceStyle } from './PooPiece'

const BIN_DROP_PADDING_PX = 16

interface DragOrigin {
  pointerId: number
  x: number
  y: number
}

export function DraggablePooPiece({ coord, binRef, onCollect }: {
  coord: PieceCoord
  binRef: RefObject<HTMLDivElement | null>
  onCollect: () => void
}) {
  const origin = useRef<DragOrigin | null>(null)
  const [offset, setOffset] = useState<{ x: number; y: number } | null>(null)

  function startDrag(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 || !event.isPrimary || origin.current) return

    event.currentTarget.setPointerCapture(event.pointerId)
    origin.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY }
    setOffset({ x: 0, y: 0 })
  }

  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    const start = origin.current
    if (!start || start.pointerId !== event.pointerId) return

    setOffset({ x: event.clientX - start.x, y: event.clientY - start.y })
  }

  function cancelDrag(event: PointerEvent<HTMLButtonElement>) {
    if (origin.current?.pointerId !== event.pointerId) return

    origin.current = null
    setOffset(null)
  }

  function dropPiece(event: PointerEvent<HTMLButtonElement>) {
    if (origin.current?.pointerId !== event.pointerId) return

    cancelDrag(event)
    const bin = binRef.current?.getBoundingClientRect()
    if (
      bin &&
      event.clientX >= bin.left - BIN_DROP_PADDING_PX &&
      event.clientX <= bin.right + BIN_DROP_PADDING_PX &&
      event.clientY >= bin.top - BIN_DROP_PADDING_PX &&
      event.clientY <= bin.bottom + BIN_DROP_PADDING_PX
    ) {
      onCollect()
    }
  }

  return (
    <button
      type="button"
      data-testid={`poo-piece-${coord.id}`}
      data-dragging={offset ? '' : undefined}
      className="play-piece -translate-x-1/2 -translate-y-1/2 play-piece--collectible"
      style={{
        ...pooPieceStyle(coord),
        transform: offset ? `translate(${offset.x}px, ${offset.y}px)` : undefined,
      }}
      aria-label="אסוף חתיכת קקי"
      onPointerDown={startDrag}
      onPointerMove={moveDrag}
      onPointerUp={dropPiece}
      onPointerCancel={cancelDrag}
      onLostPointerCapture={cancelDrag}
      onClick={(event) => {
        // Keep native keyboard and assistive activation available.
        if (event.detail === 0 && !origin.current) onCollect()
      }}
    >
      <PooGlyph size={40} mood="neutral" />
    </button>
  )
}
