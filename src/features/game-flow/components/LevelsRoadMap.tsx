import { LEVELS, type LevelId } from '../store/level-config'
import { YouAreHereMarker } from './YouAreHereMarker'

export type LevelNodeState = 'completed' | 'current' | 'locked'

export function levelNodeState(levelId: LevelId, currentLevel: LevelId): LevelNodeState {
  if (levelId < currentLevel) return 'completed'
  if (levelId === currentLevel) return 'current'
  return 'locked'
}

const MAP_WIDTH = 360
const MAP_HEIGHT = 460
// Physical coordinates keep medals aligned with the road in the RTL document.
const STOPS = [
  [57, 409], [140, 375], [236, 410], [305, 346], [237, 283],
  [135, 306], [56, 245], [106, 165], [220, 184], [299, 101],
] as const
const ROAD = 'M-18 457 C 15 427 29 425 57 409 S 111 375 140 375 S 204 414 236 410 S 305 383 305 346 S 274 284 237 283 S 169 314 135 306 S 56 283 56 245 S 74 174 106 165 S 180 189 220 184 S 277 140 299 101 S 340 64 383 71'

export function LevelsRoadMap({ currentLevel, onSelect }: {
  currentLevel: LevelId
  onSelect: (levelId: LevelId) => void
}) {
  return (
    <>
      <svg className="map-road" viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
        <path d={ROAD} className="road-edge" />
        <path d={ROAD} className="road-surface" />
        <path d={ROAD} className="road-markings" />
      </svg>
      <ol data-testid="levels-roadmap" className="map-stops">
        {LEVELS.map((level, index) => {
          const state = levelNodeState(level.id, currentLevel)
          const isCurrent = state === 'current'
          const [x, y] = STOPS[index]!
          return (
            <li className="map-stop" key={level.id} style={{ left: `${x / MAP_WIDTH * 100}%`, top: `${y / MAP_HEIGHT * 100}%` }}>
              {isCurrent && <YouAreHereMarker />}
              <button
                type="button"
                data-testid={`level-${level.id}`}
                data-state={state}
                disabled={!isCurrent}
                aria-current={isCurrent ? 'step' : undefined}
                aria-label={`שלב ${level.id}`}
                onClick={() => onSelect(level.id)}
                className="level-medal"
              >
                {level.id}
              </button>
            </li>
          )
        })}
      </ol>
    </>
  )
}
