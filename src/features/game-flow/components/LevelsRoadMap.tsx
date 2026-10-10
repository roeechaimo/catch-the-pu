import type { LevelId } from '../store/level-config'
import { LEVELS } from '../store/level-config'
import { YouAreHereMarker } from './YouAreHereMarker'

export type LevelNodeState = 'completed' | 'current' | 'locked'

export function levelNodeState(levelId: LevelId, currentLevel: LevelId): LevelNodeState {
  if (levelId < currentLevel) return 'completed'
  if (levelId === currentLevel) return 'current'
  return 'locked'
}

const NODE_CLASS: Record<LevelNodeState, string> = {
  completed: 'bg-emerald-600 text-white border-emerald-700',
  current: 'bg-amber-400 text-amber-950 border-amber-600 ring-4 ring-amber-300',
  locked: 'bg-stone-200 text-stone-400 border-stone-300',
}

export function LevelsRoadMap({
  currentLevel,
  onSelect,
}: {
  currentLevel: LevelId
  onSelect: (levelId: LevelId) => void
}) {
  return (
    <ol data-testid="levels-roadmap" className="flex flex-col items-center">
      {LEVELS.map((level, index) => {
        const state = levelNodeState(level.id, currentLevel)
        const isCurrent = state === 'current'

        return (
          <li key={level.id} className="flex flex-col items-center">
            {isCurrent ? <YouAreHereMarker /> : null}

            <button
              type="button"
              data-testid={`level-${level.id}`}
              data-state={state}
              disabled={!isCurrent}
              aria-current={isCurrent ? 'step' : undefined}
              aria-label={`שלב ${level.id}`}
              onClick={() => isCurrent && onSelect(level.id)}
              className={`flex h-14 w-14 items-center justify-center rounded-full border-2 text-xl font-extrabold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 ${
                isCurrent ? 'cursor-pointer' : 'cursor-default'
              } ${NODE_CLASS[state]}`}
            >
              {level.id}
            </button>

            {index < LEVELS.length - 1 ? (
              <span aria-hidden="true" className="h-4 w-1.5 rounded-full bg-stone-300" />
            ) : null}
          </li>
        )
      })}
    </ol>
  )
}
