import { createFileRoute } from '@tanstack/react-router'
import { LevelsScreen } from '../features/game-flow/screens/LevelsScreen'
import { ScreenGate } from '../features/game-flow/screens/ScreenGate'

export const Route = createFileRoute('/levels')({
  component: () => (
    <ScreenGate allowed={['levels']}>
      <LevelsScreen />
    </ScreenGate>
  ),
})
