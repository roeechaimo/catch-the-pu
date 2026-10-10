import { createFileRoute } from '@tanstack/react-router'
import { InfoScreen } from '../features/game-flow/screens/InfoScreen'
import { ScreenGate } from '../features/game-flow/screens/ScreenGate'

export const Route = createFileRoute('/info')({
  component: () => (
    <ScreenGate allowed={['info']}>
      <InfoScreen />
    </ScreenGate>
  ),
})
