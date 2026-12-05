import { expect, test, type Page } from '@playwright/test'

const TEST_QS = '?test=1'

type StoreApi = {
  getState: () => {
    screen: string
    dispatch: (e: { type: string; levelId?: number; outcome?: string }) => void
    settleRound: (o: 'success' | 'failure') => void
    round: { pieceLocations: readonly { id: string }[] } | null
    currentLevel: number
  }
  setState: (partial: Record<string, unknown>) => void
}

function getStore(page: Page) {
  return page.evaluateHandle(() => {
    const w = window as unknown as Record<string, unknown>
    return w.__gameFlowStore as StoreApi
  })
}

async function gotoInfo(page: Page): Promise<void> {
  await page.goto(`/${TEST_QS}`)
  await expect(page.locator('[data-testid="info-screen"]')).toBeVisible({ timeout: 5_000 })
}

async function gotoLevels(page: Page): Promise<void> {
  await gotoInfo(page)
  await page.getByRole('button', { name: 'התחל' }).click()
  await expect(page.locator('[data-testid="levels-screen"]')).toBeVisible()
}

async function gotoGame(page: Page): Promise<void> {
  await gotoLevels(page)
  await page.locator('[data-testid="level-1"]').click()
  await expect(page.locator('[data-testid="pre-game-screen"]')).toBeVisible()
  await page.evaluate(() => {
    const store = (window as unknown as Record<string, unknown>).__gameFlowStore as {
      getState: () => { dispatch: (e: { type: string }) => void }
    }
    store.getState().dispatch({ type: 'INTRO_COMPLETE' })
  })
  await expect(page.locator('[data-testid="game-screen"]')).toBeVisible()
}

async function gotoPostLevel(page: Page, outcome: 'success' | 'failure'): Promise<void> {
  await gotoGame(page)
  await page.evaluate((o) => {
    const store = (window as unknown as Record<string, unknown>).__gameFlowStore as {
      getState: () => { settleRound: (outcome: 'success' | 'failure') => void }
    }
    store.getState().settleRound(o)
  }, outcome)
  await expect(page.locator('[data-testid="post-level-screen"]')).toBeVisible()
}

async function gotoPostGame(page: Page): Promise<void> {
  await gotoLevels(page)
  await page.evaluate(() => {
    const store = (window as unknown as Record<string, unknown>).__gameFlowStore as {
      setState: (p: Record<string, unknown>) => void
    }
    store.setState({ strikesByLevel: { 1: 4 } })
    store.setState({ currentLevel: 1 })
  })
  await page.locator('[data-testid="level-1"]').click()
  await expect(page.locator('[data-testid="pre-game-screen"]')).toBeVisible()
  await page.evaluate(() => {
    const store = (window as unknown as Record<string, unknown>).__gameFlowStore as {
      getState: () => { dispatch: (e: { type: string }) => void; settleRound: (o: 'failure') => void }
    }
    store.getState().dispatch({ type: 'INTRO_COMPLETE' })
    store.getState().settleRound('failure')
  })
  await expect(page.locator('[data-testid="post-game-title"]')).toBeVisible()
}

async function gotoVictory(page: Page): Promise<void> {
  await gotoLevels(page)
  await page.evaluate(() => {
    const store = (window as unknown as Record<string, unknown>).__gameFlowStore as {
      setState: (p: Record<string, unknown>) => void
    }
    store.setState({ currentLevel: 12 })
  })
  await page.locator('[data-testid="level-12"]').click()
  await expect(page.locator('[data-testid="pre-game-screen"]')).toBeVisible()
  await page.evaluate(() => {
    const store = (window as unknown as Record<string, unknown>).__gameFlowStore as {
      getState: () => { dispatch: (e: { type: string }) => void; settleRound: (o: 'success') => void }
    }
    store.getState().dispatch({ type: 'INTRO_COMPLETE' })
    store.getState().settleRound('success')
  })
  await expect(page.locator('[data-testid="victory-title"]')).toBeVisible()
}

test.describe('dead-end walkthrough (AC-14)', () => {
  test('info CTA yields levels', async ({ page }) => {
    await gotoInfo(page)
    await page.getByRole('button', { name: 'התחל' }).click()
    await expect(page.locator('[data-testid="levels-screen"]')).toBeVisible()
  })

  test('levels current node yields pre-game', async ({ page }) => {
    await gotoLevels(page)
    await page.locator('[data-testid="level-1"]').click()
    await expect(page.locator('[data-testid="pre-game-screen"]')).toBeVisible()
  })

  test('pre-game auto-advances to game', async ({ page }) => {
    await gotoLevels(page)
    await page.locator('[data-testid="level-1"]').click()
    await expect(page.locator('[data-testid="pre-game-screen"]')).toBeVisible()
    await expect(page.locator('[data-testid="pre-game-copy"]')).toBeVisible({ timeout: 15_000 })
    await expect(page.locator('[data-testid="game-screen"]')).toBeVisible({ timeout: 10_000 })
  })

  test('post-level success auto-advances to levels', async ({ page }) => {
    await gotoPostLevel(page, 'success')
    await expect(page.locator('[data-testid="levels-screen"]')).toBeVisible({ timeout: 10_000 })
  })

  test('post-level failure auto-advances to levels', async ({ page }) => {
    await gotoPostLevel(page, 'failure')
    await expect(page.locator('[data-testid="levels-screen"]')).toBeVisible({ timeout: 10_000 })
  })

  test('post-game restart yields levels, exit yields info', async ({ page }) => {
    await gotoPostGame(page)
    await page.getByRole('button', { name: 'התחל מחדש' }).click()
    await expect(page.locator('[data-testid="levels-screen"]')).toBeVisible()

    await gotoPostGame(page)
    await page.getByRole('button', { name: 'סיים' }).click()
    await expect(page.locator('[data-testid="info-screen"]')).toBeVisible()
  })

  test('victory restart yields levels, exit yields info', async ({ page }) => {
    await gotoVictory(page)
    await page.getByRole('button', { name: 'התחל מחדש' }).click()
    await expect(page.locator('[data-testid="levels-screen"]')).toBeVisible()

    await gotoVictory(page)
    await page.getByRole('button', { name: 'סיים' }).click()
    await expect(page.locator('[data-testid="info-screen"]')).toBeVisible()
  })

  test('deep-link into /play mid-round redirects to /levels (syncFromRoute)', async ({ page }) => {
    await gotoLevels(page)
    await page.goto(`/play${TEST_QS}`)
    await expect(page.locator('[data-testid="levels-screen"]')).toBeVisible({ timeout: 5_000 })
  })

  test('deep-link into /result redirects to /levels', async ({ page }) => {
    await gotoLevels(page)
    await page.goto(`/result${TEST_QS}`)
    await expect(page.locator('[data-testid="levels-screen"]')).toBeVisible({ timeout: 5_000 })
  })
})
