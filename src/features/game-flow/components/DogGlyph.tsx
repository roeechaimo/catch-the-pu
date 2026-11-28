import dog from '../art/dog.webp'

export function DogGlyph({ size = 140 }: { size?: number }) {
  return <img className="dog-art" src={dog} width={size} alt="" draggable="false" />
}
