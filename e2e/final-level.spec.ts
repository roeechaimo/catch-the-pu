import { expect, test, type Page } from '@playwright/test'

const TEST_QS = '?test=1'

test.describe('final level victory (AC-11)', () => {
  test('success at level 10 routes directly to victory', async ({ page }) => {
    await page.goto(`/${TEST_QS}`)
    await expect(page.locator('[data-testid="info-screen"]')).toBeVisible({ timeout: 5_000 })
    await page.getByRole('button', { name: 'התחל' }).click()
    await expect(page.locator('[data-testid="levels-screen"]')).toBeVisible()

    await page.evaluate(() => {
      const store = (window as unknown as Record<string, unknown>).__gameFlowStore as {
        setState: (p: Record<string, unknown>) => void
      }
      store.setState({ currentLevel: 10 })
    })

    await expect(page.locator('[data-testid="level-10"]')).toHaveAttribute('data-state', 'current')
    await page.locator('[data-testid="level-10"]').click()
    await expect(page.locator('[data-testid="pre-game-screen"]')).toBeVisible()

    await page.evaluate(() => {
      const store = (window as unknown as Record<string, unknown>).__gameFlowStore as {
        getState: () => {
          dispatch: (e: { type: string }) => void
          settleRound: (o: 'success') => void
        }
      }
      store.getState().dispatch({ type: 'INTRO_COMPLETE' })
      store.getState().settleRound('success')
    })

    await expect(page.locator('[data-testid="victory-title"]')).toBeVisible()
    await expect(page.getByText('ניצחת!')).toBeVisible()
    await expect(page.getByRole('button', { name: 'התחל מחדש' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'סיים' })).toBeVisible()
  })
})
