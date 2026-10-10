import type { StoreApi } from 'zustand/vanilla'
import type { Screen } from '../machine/events'
import {
  LEGAL_SCREENS_BY_PATH,
  PATH_BY_SCREEN,
  type GameFlowStore,
} from './game-flow.store'

export interface NavigateOptions {
  readonly to: string
  readonly replace: boolean
}

export interface RouterLike {
  navigate(options: NavigateOptions): Promise<unknown> | unknown
}

const ENTRY_SCREENS: ReadonlySet<Screen> = new Set<Screen>([
  'loading',
  'info',
  'levels',
])

export function shouldReplace(from: Screen, _to: Screen): boolean {
  return !ENTRY_SCREENS.has(from)
}

export function createRouterAdapter(
  store: StoreApi<GameFlowStore>,
  router: RouterLike,
): () => void {
  let previous = store.getState().screen

  return store.subscribe((state) => {
    const next = state.screen
    if (next === previous) return

    const from = previous
    previous = next

    if (PATH_BY_SCREEN[next] === PATH_BY_SCREEN[from]) return

    void router.navigate({ to: PATH_BY_SCREEN[next], replace: shouldReplace(from, next) })
  })
}

export function syncFromRoute(
  store: StoreApi<GameFlowStore>,
  router: RouterLike,
  pathname: string,
): void {
  const legal = LEGAL_SCREENS_BY_PATH[pathname]
  if (!legal) return

  store.getState().syncFromRoute(pathname)

  const { screen } = store.getState()
  if (!legal.includes(screen)) {
    void router.navigate({ to: PATH_BY_SCREEN[screen], replace: true })
  }
}
