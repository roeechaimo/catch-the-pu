import { createRootRoute, HeadContent, Outlet, Scripts, useLocation, useRouter } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import appCss from '../styles/app.css?url'
import logicalCss from '../styles/rtl/logical.css?url'
import { createGameFlowStore } from '../features/game-flow/store/game-flow.store'
import { GameFlowStoreProvider } from '../features/game-flow/store/game-flow-context'
import {
  createRouterAdapter,
  syncFromRoute,
} from '../features/game-flow/store/router-adapter'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'תפוס את הקקי' },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'stylesheet', href: logicalCss },
    ],
  }),
  component: RootComponent,
  shellComponent: RootDocument,
})

function RootComponent() {
  const [store] = useState(() => createGameFlowStore())
  const router = useRouter()
  const pathname = useLocation({ select: (location) => location.pathname })

  useEffect(() => createRouterAdapter(store, router), [store, router])

  useEffect(() => {
    syncFromRoute(store, router, pathname)
  }, [store, router, pathname])

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (!new URLSearchParams(window.location.search).has('test')) return
    const w = window as unknown as Record<string, unknown>
    w.__gameFlowStore = store
    return () => {
      delete w.__gameFlowStore
    }
  }, [store])

  return (
    <GameFlowStoreProvider store={store}>
      <Outlet />
    </GameFlowStoreProvider>
  )
}

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="he" dir="rtl">
      <head>
        <HeadContent />
      </head>
      <body className="min-h-dvh bg-stone-50 text-stone-900 antialiased">
        {children}
        <Scripts />
      </body>
    </html>
  )
}
