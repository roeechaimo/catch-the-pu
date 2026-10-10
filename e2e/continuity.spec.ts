import { expect, test, type Page } from '@playwright/test'

const TEST_QS = '?test=1'

interface Box {
  id: string
  cx: number
  cy: number
}

async function capturePieceCenters(page: Page): Promise<Box[]> {
  return page.evaluate(() => {
    const field = document.querySelector<HTMLElement>('[data-testid="play-field"]')
    if (!field) throw new Error('play-field not found')
    const fieldRect = field.getBoundingClientRect()
    const els = Array.from(
      document.querySelectorAll<HTMLElement>('[data-testid^="poo-piece-"]'),
    )
    return els.map((el) => {
      const rect = el.getBoundingClientRect()
      return {
        id: el.dataset.testid ?? '',
        cx: rect.left + rect.width / 2 - fieldRect.left,
        cy: rect.top + rect.height / 2 - fieldRect.top,
      }
    })
  })
}

async function navigateToGame(page: Page): Promise<void> {
  await page.goto(`/${TEST_QS}`)
  await expect(page.locator('[data-testid="info-screen"]')).toBeVisible({ timeout: 5_000 })
  await page.getByRole('button', { name: 'התחל' }).click()
  await expect(page.locator('[data-testid="levels-screen"]')).toBeVisible()
  await page.locator('[data-testid="level-1"]').click()
  await expect(page.locator('[data-testid="pre-game-screen"]')).toBeVisible()
}

test.describe('continuity (AC-5)', () => {
  test('pre-game piece boxes match game-screen boxes within 0.5px', async ({ page }) => {
    await navigateToGame(page)

    await expect(page.locator('[data-testid^="poo-piece-"]').first()).toBeVisible({
      timeout: 5_000,
    })

    const preGameBoxes = await capturePieceCenters(page)
    expect(preGameBoxes.length).toBeGreaterThan(0)

    await page.evaluate(() => {
      const store = (window as unknown as Record<string, unknown>).__gameFlowStore as {
        getState: () => { dispatch: (e: { type: string }) => void }
      }
      store.getState().dispatch({ type: 'INTRO_COMPLETE' })
    })

    await expect(page.locator('[data-testid="game-screen"]')).toBeVisible({ timeout: 5_000 })

    const gameBoxes = await capturePieceCenters(page)
    expect(gameBoxes.length).toBe(preGameBoxes.length)

    const preById = new Map(preGameBoxes.map((b) => [b.id, b]))
    for (const box of gameBoxes) {
      const pre = preById.get(box.id)
      expect(pre, `piece ${box.id} exists in pre-game`).toBeDefined()
      expect(Math.abs(box.cx - pre!.cx), `piece ${box.id} cx`).toBeLessThanOrEqual(0.5)
      expect(Math.abs(box.cy - pre!.cy), `piece ${box.id} cy`).toBeLessThanOrEqual(0.5)
    }
  })
})
