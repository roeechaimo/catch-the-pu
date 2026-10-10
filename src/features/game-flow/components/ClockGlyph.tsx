export function ClockGlyph({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="20" cy="20" r="17" fill="#FEF3C7" stroke="#B45309" strokeWidth="3" />
      <path
        d="M20 9v12l8 5"
        stroke="#B45309"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  )
}
