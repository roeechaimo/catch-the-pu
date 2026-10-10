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

export const STRIKE_LIMIT = 6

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
]

const TEST_TIME_LIMIT_MS = 1_000

function isTestMode(): boolean {
  return (
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).has('test')
  )
}

export function getLevel(levelId: LevelId): LevelConfig | undefined {
  const level = LEVELS.find((l) => l.id === levelId)
  if (!level) return undefined
  if (isTestMode()) {
    return { ...level, timeLimitMs: TEST_TIME_LIMIT_MS }
  }
  return level
}

export function isFinalLevel(levelId: LevelId): boolean {
  return levelId === LEVELS.length
}

const MIN_X = 0.08
const MAX_X = 0.92
const MIN_Y = 0.05
const MAX_Y = 0.72

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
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
  const cols = Math.ceil(Math.sqrt(count * 1.6))
  const rows = Math.ceil(count / cols)

  const coords: PieceCoord[] = []
  for (let i = 0; i < count; i += 1) {
    const row = Math.floor(i / cols)
    const col = i % cols
    const jitterX = deterministicUnit(seed * 9_973 + i)
    const jitterY = deterministicUnit(seed * 7_919 + i * 3)

    const x = (col + 0.5) / cols + (jitterX - 0.5) * (0.6 / cols)
    const y = (row + 0.5) / rows + (jitterY - 0.5) * (0.6 / rows)

    coords.push({
      id: `pu-${level.id}-${i}`,
      x: clamp(x, MIN_X, MAX_X),
      y: clamp(y, MIN_Y, MAX_Y),
    })
  }
  return coords
}
