export type LevelId = number

export interface PieceCoord {
  readonly id: string
  readonly x: number
  readonly y: number
}

export interface LevelConfig {
  readonly id: LevelId
  readonly timeLimitMs: number
  readonly target: number
  readonly completionCondition: {
    readonly type: 'collectAll'
    readonly target: number
  }
}

export const MAX_ATTEMPTS_PER_LEVEL = 5

export const LEVELS: readonly LevelConfig[] = [
  { id: 1, timeLimitMs: 30_000, target: 8, completionCondition: { type: 'collectAll', target: 8 } },
  { id: 2, timeLimitMs: 30_000, target: 10, completionCondition: { type: 'collectAll', target: 10 } },
  { id: 3, timeLimitMs: 30_000, target: 12, completionCondition: { type: 'collectAll', target: 12 } },
  { id: 4, timeLimitMs: 20_000, target: 12, completionCondition: { type: 'collectAll', target: 12 } },
  { id: 5, timeLimitMs: 20_000, target: 14, completionCondition: { type: 'collectAll', target: 14 } },
  { id: 6, timeLimitMs: 20_000, target: 16, completionCondition: { type: 'collectAll', target: 16 } },
  { id: 7, timeLimitMs: 20_000, target: 18, completionCondition: { type: 'collectAll', target: 18 } },
  { id: 8, timeLimitMs: 20_000, target: 20, completionCondition: { type: 'collectAll', target: 20 } },
  { id: 9, timeLimitMs: 20_000, target: 22, completionCondition: { type: 'collectAll', target: 22 } },
  { id: 10, timeLimitMs: 20_000, target: 24, completionCondition: { type: 'collectAll', target: 24 } },
  { id: 11, timeLimitMs: 16_000, target: 24, completionCondition: { type: 'collectAll', target: 24 } },
  { id: 12, timeLimitMs: 16_000, target: 26, completionCondition: { type: 'collectAll', target: 26 } },
]

export function getLevel(levelId: LevelId): LevelConfig | undefined {
  return LEVELS.find((level) => level.id === levelId)
}

export function isFinalLevel(levelId: LevelId): boolean {
  return levelId === LEVELS.length
}

function deterministicUnit(seed: number): number {
  const t = Math.sin(seed) * 10_000
  return t - Math.floor(t)
}

export function generatePieceLocations(
  level: LevelConfig,
  seed: number = level.id,
): readonly PieceCoord[] {
  const count = level.target
  const cols = Math.ceil(Math.sqrt(count))
  const rows = Math.ceil(count / cols)

  const coords: PieceCoord[] = []
  for (let i = 0; i < count; i += 1) {
    const row = Math.floor(i / cols)
    const column = i % cols
    const col = row % 2 === 0 ? column : cols - column - 1
    const jitterX = deterministicUnit(seed * 9_973 + i)
    const jitterY = deterministicUnit(seed * 7_919 + i * 3)

    const x = 0.04 + 0.92 * (col + 0.5 + (jitterX - 0.5) * 0.2) / cols
    const y = 0.05 + 0.9 * (row + 0.5 + (jitterY - 0.5) * 0.24) / rows

    coords.push({
      id: `pu-${level.id}-${i}`,
      x,
      y,
    })
  }
  return coords
}
