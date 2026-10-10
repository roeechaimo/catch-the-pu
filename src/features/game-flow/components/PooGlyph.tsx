export type PooMood = 'happy' | 'neutral' | 'sad'

const MOUTH_PATH: Record<PooMood, string> = {
  happy: 'M16.6 26.4c.9.9 2 1.4 3.4 1.4s2.5-.5 3.4-1.4',
  neutral: 'M16.6 27.2h6.8',
  sad: 'M16.6 28.4c.9-.9 2-1.4 3.4-1.4s2.5.5 3.4 1.4',
}

export function PooGlyph({
  size = 40,
  mood = 'neutral',
  className,
}: {
  size?: number
  mood?: PooMood
  className?: string
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <ellipse cx="20" cy="33.5" rx="17" ry="5.5" fill="#6B4423" opacity="0.25" />
      <path
        d="M20 5.5c3.6 0 6.2 2.7 6.2 5.8 0 .9-.2 1.8-.6 2.5 3.1 1.3 5.3 4.2 5.3 7.6 0 4.7-4.6 8.6-10.9 8.6S9.1 26.1 9.1 21.4c0-3.4 2.2-6.3 5.3-7.6a5.8 5.8 0 0 1-.6-2.5c0-3.1 2.6-5.8 6.2-5.8Z"
        fill="#8B5A2B"
      />
      <path
        d="M20 10.2c2.5 0 4.2 1.7 4.2 3.8 0 .6-.1 1.2-.4 1.7 2.4 1 4.1 3.2 4.1 5.7 0 3.4-3.5 6.2-7.9 6.2s-7.9-2.8-7.9-6.2c0-2.5 1.7-4.7 4.1-5.7a3 3 0 0 1-.4-1.7c0-2.1 1.7-3.8 4.2-3.8Z"
        fill="#A9713F"
      />
      <path
        d="M20 14.8c1.5 0 2.6 1 2.6 2.3 0 .4-.1.8-.3 1.1 1.6.6 2.7 2 2.7 3.6 0 2.2-2.3 3.9-5 3.9s-5-1.7-5-3.9c0-1.6 1.1-3 2.7-3.6a1.8 1.8 0 0 1-.3-1.1c0-1.3 1.1-2.3 2.6-2.3Z"
        fill="#C48955"
      />
      <circle cx="15.4" cy="23.6" r="1.15" fill="#3B2412" />
      <circle cx="24.6" cy="23.6" r="1.15" fill="#3B2412" />
      <path
        d={MOUTH_PATH[mood]}
        stroke="#3B2412"
        strokeWidth="1.3"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  )
}
