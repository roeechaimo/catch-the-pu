import { createFileRoute } from '@tanstack/react-router'
import { LoadingScreen } from '../features/game-flow/screens/LoadingScreen'
import { ScreenGate } from '../features/game-flow/screens/ScreenGate'

export const Route = createFileRoute('/')({
  component: () => (
    <ScreenGate allowed={['loading']}>
      <LoadingScreen />
    </ScreenGate>
  ),
})
