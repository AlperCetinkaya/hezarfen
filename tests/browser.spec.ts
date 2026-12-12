import { test, expect } from '@playwright/test'

test('F06/F07 launch, fly, pause, resume and reset', async ({ page }, testInfo) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto('/')
  const start = page.getByRole('button', { name: 'Fırlat' })
  await expect(start).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('launch.png') })
  await page.locator('#heading').press('ArrowRight')
  await expect(page.locator('#bearing')).toHaveText('1°')
  await start.click()
  const range = page.locator('#range')
  await expect(range).toHaveText(/^[1-9]\d*,\d m$/)
  await page.screenshot({ path: testInfo.outputPath('flight.png') })
  await page.keyboard.down('s')
  await expect(page.locator('#notice')).toHaveText('Tutunma kaybı · W ile burnu indir', {
    timeout: 15000,
  })
  await page.keyboard.up('s')
  await page.keyboard.down('w')
  await expect(page.locator('#notice')).not.toContainText('Tutunma', { timeout: 15000 })
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await expect(page.locator('#vertical')).toHaveText(/^-0,/, { timeout: 10000 })
  await page.keyboard.up('w')
  await page.keyboard.press('Escape')
  await expect(page.locator('#notice')).toHaveText('Duraklatıldı')
  const paused = await range.innerText()
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  )
  await expect(range).toHaveText(paused)
  await page.getByRole('button', { name: 'Devam et' }).click()
  await expect(range).not.toHaveText(paused)
  await page.keyboard.press('r')
  await expect(start).toBeVisible()
  await expect(page.locator('#bearing')).toHaveText('1°')
  expect(errors).toEqual([])
})
