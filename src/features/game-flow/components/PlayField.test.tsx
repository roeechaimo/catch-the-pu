// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest'
import { render, type Rendered } from '../../../test/render'
import { PlayField, getPixelRect } from './PlayField'
import { PooPiece, pooPieceStyle } from './PooPiece'
import { TrashCan, TrashCanGlyph } from './TrashCan'

let active: Rendered | null = null

afterEach(() => {
  active?.unmount()
  active = null
})

describe('getPixelRect (plan §4.5)', () => {
  it('converts normalized 0–1 coordinates to pixels', () => {
    expect(getPixelRect({ x: 0.5, y: 0.5 }, { width: 800, height: 500 })).toEqual({
      left: 400,
      top: 250,
    })
    expect(getPixelRect({ x: 0, y: 0 }, { width: 375, height: 600 })).toEqual({
      left: 0,
      top: 0,
    })
    expect(getPixelRect({ x: 1, y: 1 }, { width: 1280, height: 800 })).toEqual({
      left: 1280,
      top: 800,
    })
  })
})

describe('PooPiece (documented left/top exception, plan §6.5)', () => {
  it('centres the piece at 50%/50% via left/top percentages and translate(-50%,-50%)', () => {
    active = render(<PooPiece coord={{ id: 'a', x: 0.5, y: 0.5 }} pieceId="a" />)

    const el = active.container.querySelector('[data-testid="poo-piece-a"]') as HTMLElement
    expect(el.style.left).toBe('50%')
    expect(el.style.top).toBe('50%')
    expect(el.className).toContain('-translate-x-1/2')
    expect(el.className).toContain('-translate-y-1/2')
  })

  it('maps arbitrary normalised coords to matching percentages at any container width', () => {
    const style = pooPieceStyle({ x: 0.25, y: 0.75 })
    expect(style).toEqual({ left: '25%', top: '75%' })

    active = render(
      <PlayField>
        <PooPiece coord={{ id: 'b', x: 0.25, y: 0.75 }} pieceId="b" />
      </PlayField>,
    )

    const el = active.container.querySelector('[data-testid="poo-piece-b"]') as HTMLElement
    expect(el.style.left).toBe('25%')
    expect(el.style.top).toBe('75%')
  })

  it('honours the hidden flag by setting opacity 0', () => {
    active = render(<PooPiece coord={{ id: 'c', x: 0.1, y: 0.1 }} pieceId="c" hidden />)
    const el = active.container.querySelector('[data-testid="poo-piece-c"]') as HTMLElement
    expect(el.style.opacity).toBe('0')
  })

  it('renders a poo glyph inside the positioned wrapper', () => {
    active = render(<PooPiece coord={{ id: 'd', x: 0.5, y: 0.5 }} pieceId="d" />)
    expect(active.container.querySelector('img[src*="piece.webp"]')).not.toBeNull()
  })
})

describe('PlayField', () => {
  it('renders a positioned container for children', () => {
    active = render(<PlayField>child</PlayField>)

    const el = active.container.querySelector('[data-testid="play-field"]') as HTMLElement
    expect(el.className).toContain('relative')
    expect(el.textContent).toBe('child')
  })

  it('passes metrics to a function child', () => {
    active = render(
      <PlayField>
        {(metrics) => <span data-testid="metrics">{`${metrics.width}x${metrics.height}`}</span>}
      </PlayField>,
    )

    expect(active.container.querySelector('[data-testid="metrics"]')).not.toBeNull()
  })
})

describe('TrashCan (NFR-6 shared asset)', () => {
  it('renders the same glyph wherever it appears', () => {
    const first = render(<TrashCan size={80} />)
    const firstImage = first.container.querySelector('img')?.getAttribute('src')
    first.unmount()

    const second = render(<TrashCanGlyph size={80} />)
    const secondImage = second.container.querySelector('img')?.getAttribute('src')
    second.unmount()

    expect(firstImage).toContain('bin.webp')
    expect(firstImage).toBe(secondImage)
  })

  it('shows the collected count overlay when given', () => {
    active = render(<TrashCan count={0} />)
    expect(active.container.querySelector('[data-testid="trash-count"]')?.textContent).toBe('0')
  })

  it('omits the count overlay when no count is supplied', () => {
    active = render(<TrashCan />)
    expect(active.container.querySelector('[data-testid="trash-count"]')).toBeNull()
  })

  it('accepts a label slot for the count', () => {
    active = render(
      <TrashCan count={7}>
        <span data-testid="slot">extra</span>
      </TrashCan>,
    )
    expect(active.container.querySelector('[data-testid="trash-count"]')?.textContent).toBe('7')
    expect(active.container.querySelector('[data-testid="slot"]')?.textContent).toBe('extra')
  })
})
