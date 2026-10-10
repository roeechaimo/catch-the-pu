import { createContext, useContext } from 'react'
import { useStore } from 'zustand'
import type { StoreApi } from 'zustand/vanilla'
import type { GameFlowStore } from './game-flow.store'

const GameFlowStoreContext = createContext<StoreApi<GameFlowStore> | null>(null)

export function GameFlowStoreProvider({
  store,
  children,
}: {
  store: StoreApi<GameFlowStore>
  children: React.ReactNode
}) {
  return (
    <GameFlowStoreContext.Provider value={store}>{children}</GameFlowStoreContext.Provider>
  )
}

export function useGameFlowStore(): StoreApi<GameFlowStore> {
  const store = useContext(GameFlowStoreContext)
  if (!store) {
    throw new Error('useGameFlowStore must be used inside <GameFlowStoreProvider>')
  }
  return store
}

export function useGameFlow<T>(selector: (state: GameFlowStore) => T): T {
  const store = useGameFlowStore()
  return useStore(store, selector)
}

export function useGameFlowDispatch(): GameFlowStore['dispatch'] {
  return useGameFlow((state) => state.dispatch)
}
