import type { Locator, Page } from '@playwright/test'

interface Point {
  x: number
  y: number
}

export async function centerOf(locator: Locator): Promise<Point> {
  const bounds = await locator.boundingBox()
  if (!bounds) throw new Error('The drag source or target is outside the playfield')
  return { x: Math.round(bounds.x + bounds.width / 2), y: Math.round(bounds.y + bounds.height / 2) }
}

export async function dragPiece(page: Page, piece: Locator, target: Locator | Point) {
  const start = await centerOf(piece)
  const end = 'x' in target ? target : await centerOf(target)
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move(end.x, end.y, { steps: 5 })
  await page.mouse.up()
}

export async function dragPieceByTouch(page: Page, piece: Locator, target: Locator | Point) {
  const start = await centerOf(piece)
  const end = 'x' in target ? target : await centerOf(target)
  const session = await page.context().newCDPSession(page)

  try {
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] })
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 }],
    })
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [end] })
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  } finally {
    await session.detach()
  }
}
