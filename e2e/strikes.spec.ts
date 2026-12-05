import { expect, test, type Page } from '@playwright/test'

const TEST_QS = '?test=1'

async function gotoLevels(page: Page): Promise<void> {
  await page.goto(`/${TEST_QS}`)
  await expect(page.locator('[data-testid="info-screen"]')).toBeVisible({ timeout: 5_000 })
  await page.getByRole('button', { name: 'התחל' }).click()
  await expect(page.locator('[data-testid="levels-screen"]')).toBeVisible()
}

async function failRound(page: Page, attempts: number): Promise<void> {
  await page.locator('[data-testid="level-1"]').click()
  await expect(page.locator('[data-testid="pre-game-screen"]')).toBeVisible()
  await page.evaluate(() => {
    const store = (window as unknown as Record<string, unknown>).__gameFlowStore as {
      getState: () => { dispatch: (e: { type: string }) => void }
    }
    store.getState().dispatch({ type: 'INTRO_COMPLETE' })
  })
  const counter = page.getByTestId('attempts-remaining')
  await expect(counter).toHaveText(`ניסיונות שנותרו: ${attempts}`)

  await page.evaluate(() => {
    const store = (window as unknown as Record<string, unknown>).__gameFlowStore as {
      getState: () => { settleRound: (o: 'failure') => void }
    }
    store.getState().settleRound('failure')
  })
  await expect(page.getByTestId('post-level-screen').getByTestId('attempts-remaining'))
    .toHaveText(`ניסיונות שנותרו: ${attempts - 1}`)
}

test.describe('strikes path (AC-10)', () => {
  test('fifth failure routes to post-game; restart resets, exit returns to info', async ({
    page,
  }) => {
    await gotoLevels(page)

    for (let i = 0; i < 4; i += 1) {
      await failRound(page, 5 - i)
      await expect(page.locator('[data-testid="post-level-screen"]')).toBeVisible()
      await page.evaluate(() => {
        const store = (window as unknown as Record<string, unknown>).__gameFlowStore as {
          getState: () => { dispatch: (e: { type: string }) => void }
        }
        store.getState().dispatch({ type: 'RESULT_ACK' })
      })
      await expect(page.locator('[data-testid="levels-screen"]')).toBeVisible({ timeout: 5_000 })
    }

    await failRound(page, 1)
    await expect(page.getByTestId('post-level-title')).toHaveText('נפסלת')
    await expect(page.locator('[data-testid="post-game-title"]')).toBeVisible()
    await expect(page.getByText('הפסדת')).toBeVisible()

    await page.getByRole('button', { name: 'התחל מחדש' }).click()
    await expect(page.locator('[data-testid="levels-screen"]')).toBeVisible()
    await expect(page.locator('[data-testid="level-1"]')).toHaveAttribute('data-state', 'current')

    await failRound(page, 5)
    await page.evaluate(() => {
      const store = (window as unknown as Record<string, unknown>).__gameFlowStore as {
        getState: () => { dispatch: (e: { type: string }) => void }
      }
      store.getState().dispatch({ type: 'RESULT_ACK' })
    })
    await expect(page.getByTestId('levels-screen')).toBeVisible()

    await page.evaluate(() => {
      const store = (window as unknown as Record<string, unknown>).__gameFlowStore as {
        setState: (p: Record<string, unknown>) => void
      }
      store.setState({ strikesByLevel: { 1: 4 } })
    })

    await failRound(page, 1)
    await expect(page.getByTestId('post-level-title')).toHaveText('נפסלת')
    await expect(page.locator('[data-testid="post-game-title"]')).toBeVisible()
    await page.getByRole('button', { name: 'סיים' }).click()
    await expect(page.locator('[data-testid="info-screen"]')).toBeVisible()
  })
})
