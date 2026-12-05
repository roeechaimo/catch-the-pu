import type { LevelId } from '../store/level-config'
import { isFinalLevel, MAX_ATTEMPTS_PER_LEVEL } from '../store/level-config'
import type { Outcome } from './events'

export { isFinalLevel }

export function attemptLimitReached(strikes: number): boolean {
  return strikes >= MAX_ATTEMPTS_PER_LEVEL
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
