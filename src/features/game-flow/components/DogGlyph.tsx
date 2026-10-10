export function DogGlyph({ size = 120, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={Math.round(size * 0.75)}
      viewBox="0 0 80 60"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path d="M14 28C8 24 3 16 5 9c4 3 9 8 12 14" fill="#A0714A" />
      <rect x="24" y="40" width="7" height="14" rx="3.5" fill="#B5813F" />
      <rect x="42" y="40" width="7" height="14" rx="3.5" fill="#B5813F" />
      <ellipse cx="40" cy="32" rx="23" ry="14" fill="#C9924B" />
      <ellipse cx="40" cy="36" rx="17" ry="8" fill="#DCAC6B" />
      <circle cx="63" cy="20" r="13" fill="#C9924B" />
      <path d="M54 9c-4-6 1-11 6-10s6 7 3 11" fill="#8B5A2B" />
      <ellipse cx="73" cy="24" rx="7" ry="5.5" fill="#E8C48E" />
      <circle cx="78" cy="22" r="2.2" fill="#3B2412" />
      <circle cx="65" cy="17" r="1.8" fill="#3B2412" />
      <circle cx="65.6" cy="16.4" r="0.6" fill="#FFFFFF" />
    </svg>
  )
}
