export function OutcomeGlyph({
  outcome,
  size = 44,
}: {
  outcome: 'success' | 'failure'
  size?: number
}) {
  const isSuccess = outcome === 'success'
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      aria-hidden="true"
      focusable="false"
      data-testid={`outcome-glyph-${outcome}`}
    >
      <circle cx="22" cy="22" r="20" fill={isSuccess ? '#DCFCE7' : '#FEE2E2'} />
      {isSuccess ? (
        <path
          d="M12 22.5l7 7 13-14"
          fill="none"
          stroke="#16A34A"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M14 14l16 16M30 14L14 30"
          fill="none"
          stroke="#DC2626"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
      )}
    </svg>
  )
}
