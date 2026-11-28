import bin from '../art/bin.webp'
import type { ReactNode } from 'react'

export function TrashCanGlyph({ size = 96, className }: { size?: number; className?: string }) {
  return <img src={bin} width={size} alt="" draggable="false" className={className} />
}

export function TrashCan({
  count,
  size = 96,
  label,
  children,
}: {
  count?: number
  size?: number
  label?: string
  children?: ReactNode
}) {
  return (
    <div className="relative inline-flex flex-col items-center" data-testid="trash-can">
      <div className="relative">
        <TrashCanGlyph size={size} />
        {count !== undefined ? (
          <span
            data-testid="trash-count"
            aria-label={label ?? `נאספו ${count}`}
            className="bin-count"
          >
            {count}
          </span>
        ) : null}
      </div>
      {children}
    </div>
  )
}
