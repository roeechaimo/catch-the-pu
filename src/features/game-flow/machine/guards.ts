import type { LevelId } from '../store/level-config'
import { isFinalLevel, STRIKE_LIMIT } from '../store/level-config'
import type { Outcome } from './events'

export { isFinalLevel }

export function strikeLimitExceeded(strikes: number): boolean {
  return strikes > STRIKE_LIMIT
}

export function outcomeIs(outcome: Outcome, want: Outcome): boolean {
  return outcome === want
}

export function isPlayableLevel(levelId: LevelId, currentLevel: LevelId): boolean {
  return levelId === currentLevel
}

export const SUCCESS_WINS_TIES = true

export function successWinsTie(): boolean {
  return SUCCESS_WINS_TIES
}
