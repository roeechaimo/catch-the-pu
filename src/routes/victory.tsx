import { createFileRoute } from '@tanstack/react-router'
import { VictoryScreen } from '../features/game-flow/screens/VictoryScreen'
import { ScreenGate } from '../features/game-flow/screens/ScreenGate'

export const Route = createFileRoute('/victory')({
  component: () => (
    <ScreenGate allowed={['victory']}>
      <VictoryScreen />
    </ScreenGate>
  ),
})
