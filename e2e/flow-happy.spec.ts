import { expect, test } from '@playwright/test'

const TEST_QS = '?test=1'

test.describe('flow-happy (AC-1, AC-2, AC-3, AC-9)', () => {
  test('loading → info → levels → pre-game → game → post-level → levels with marker on 2', async ({
    page,
  }) => {
    await page.goto(`/${TEST_QS}`)

    await expect(page.locator('[data-testid="loading-screen"]')).toBeVisible()
    await expect(page.locator('[data-testid="info-screen"]')).toBeVisible({ timeout: 5_000 })

    await expect(page.getByRole('button', { name: 'התחל' })).toBeVisible()
    await page.getByRole('button', { name: 'התחל' }).click()

    await expect(page.locator('[data-testid="levels-screen"]')).toBeVisible()
    await expect(page.locator('[data-testid="you-are-here"]')).toBeVisible()
    await expect(page.locator('[data-testid="level-1"]')).toHaveAttribute('data-state', 'current')

    await page.locator('[data-testid="level-1"]').click()

    await expect(page.locator('[data-testid="pre-game-screen"]')).toBeVisible()
    await expect(page.locator('[data-testid="pre-game-copy"]')).toBeVisible({ timeout: 15_000 })
    await expect(page.getByText('יאלה מתחילים')).toBeVisible()

    await expect(page.locator('[data-testid="game-screen"]')).toBeVisible({ timeout: 10_000 })

    await page.evaluate(() => {
      const store = (window as unknown as Record<string, unknown>).__gameFlowStore as {
        getState: () => {
          round: { pieceLocations: readonly { id: string }[] } | null
          collectPiece: (id: string) => void
        }
      }
      const round = store.getState().round
      if (!round) throw new Error('no active round')
      for (const piece of round.pieceLocations) {
        store.getState().collectPiece(piece.id)
      }
    })

    await expect(page.locator('[data-testid="post-level-screen"]')).toBeVisible({ timeout: 5_000 })

    await expect(page.locator('[data-testid="levels-screen"]')).toBeVisible({ timeout: 10_000 })
    await expect(page.locator('[data-testid="you-are-here"]')).toBeVisible()
    await expect(page.locator('[data-testid="level-2"]')).toHaveAttribute('data-state', 'current')
  })
})
