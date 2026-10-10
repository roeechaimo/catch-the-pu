import type { ReactNode } from 'react'

export function TrashCanGlyph({ size = 96, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={Math.round(size * 1.15)}
      viewBox="0 0 48 56"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path d="M10 12h28l-2.4 38.2A4 4 0 0 1 31.6 54H16.4a4 4 0 0 1-4-3.8L10 12Z" fill="#9CA3AF" />
      <path
        d="M10 12h28l-.8 12.6c-3.2 1.6-8.6 2.6-13.2 2.6s-10-1-13.2-2.6L10 12Z"
        fill="#B0B7C3"
      />
      <path d="M6 8.5A2.5 2.5 0 0 1 8.5 6h31A2.5 2.5 0 0 1 42 8.5V11H6V8.5Z" fill="#6B7280" />
      <rect x="19" y="2.5" width="10" height="4" rx="2" fill="#6B7280" />
      <g fill="#7C8798">
        <rect x="15" y="28" width="3" height="20" rx="1.5" />
        <rect x="22.5" y="28" width="3" height="20" rx="1.5" />
        <rect x="30" y="28" width="3" height="20" rx="1.5" />
      </g>
    </svg>
  )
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
            aria-label={label ?? `אוספת ${count}`}
            className="absolute inset-x-0 bottom-[22%] text-center text-[clamp(1rem,4vw,1.75rem)] font-extrabold tabular-nums text-stone-900"
          >
            {count}
          </span>
        ) : null}
      </div>
      {children}
    </div>
  )
}
