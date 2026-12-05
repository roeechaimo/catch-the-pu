import { describe, expect, it } from 'vitest'
import {
  generatePieceLocations,
  getLevel,
  isFinalLevel,
  LEVELS,
  MAX_ATTEMPTS_PER_LEVEL,
} from './level-config'

const SPEC_TABLE = [
  { id: 1, target: 8, timeLimitMs: 30_000 },
  { id: 2, target: 10, timeLimitMs: 30_000 },
  { id: 3, target: 12, timeLimitMs: 30_000 },
  { id: 4, target: 12, timeLimitMs: 20_000 },
  { id: 5, target: 14, timeLimitMs: 20_000 },
  { id: 6, target: 16, timeLimitMs: 20_000 },
  { id: 7, target: 18, timeLimitMs: 20_000 },
  { id: 8, target: 20, timeLimitMs: 20_000 },
  { id: 9, target: 22, timeLimitMs: 20_000 },
  { id: 10, target: 24, timeLimitMs: 20_000 },
  { id: 11, target: 24, timeLimitMs: 16_000 },
  { id: 12, target: 26, timeLimitMs: 16_000 },
] as const

describe('level-config', () => {
  it('has exactly 12 levels', () => {
    expect(LEVELS).toHaveLength(12)
  })

  it.each(SPEC_TABLE)('level $id matches spec §5.10', ({ id, target, timeLimitMs }) => {
    const level = getLevel(id)
    expect(level).toBeDefined()
    expect(level?.id).toBe(id)
    expect(level?.target).toBe(target)
    expect(level?.timeLimitMs).toBe(timeLimitMs)
    expect(level?.completionCondition).toEqual({ type: 'collectAll', target })
  })

  it('getLevel returns undefined for an unknown level', () => {
    expect(getLevel(13)).toBeUndefined()
    expect(getLevel(0)).toBeUndefined()
  })

  it('derives final level only from LEVELS.length', () => {
    expect(isFinalLevel(LEVELS.length)).toBe(true)
    expect(isFinalLevel(LEVELS.length - 1)).toBe(false)
    expect(isFinalLevel(10)).toBe(false)
    expect(isFinalLevel(11)).toBe(false)
    expect(isFinalLevel(12)).toBe(true)
  })

  it('exposes the strike limit shared with the Hebrew copy', () => {
    expect(MAX_ATTEMPTS_PER_LEVEL).toBe(5)
  })

  it.each(SPEC_TABLE)('generates exactly $target normalized coords for level $id', ({
    id,
    target,
  }) => {
    const level = getLevel(id)
    if (!level) throw new Error(`missing level ${id}`)

    const coords = generatePieceLocations(level)

    expect(coords).toHaveLength(target)
    for (const [index, coord] of coords.entries()) {
      expect(coord.x).toBeGreaterThanOrEqual(0)
      expect(coord.x).toBeLessThanOrEqual(1)
      expect(coord.y).toBeGreaterThanOrEqual(0)
      expect(coord.y).toBeLessThanOrEqual(1)
      expect(coord.id).toBe(`pu-${id}-${index}`)
    }
  })

  it('is deterministic for the same seed and differs across seeds', () => {
    const level = getLevel(1)
    if (!level) throw new Error('missing level 1')

    const a = generatePieceLocations(level)
    const b = generatePieceLocations(level)
    const c = generatePieceLocations(level, 99)

    expect(a).toEqual(b)
    expect(a).not.toEqual(c)
  })
})
