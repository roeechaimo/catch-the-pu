import piece from '../art/piece.webp'
import happy from '../art/happy.webp'
import sad from '../art/sad.webp'

const ART = { neutral: piece, happy, sad }

export function PooGlyph({ size = 40, mood = 'neutral' }: {
  size?: number
  mood?: keyof typeof ART
}) {
  return (
    <img
      className="poo-art"
      data-mood={mood}
      src={ART[mood]}
      width={size}
      alt=""
      draggable="false"
    />
  )
}
