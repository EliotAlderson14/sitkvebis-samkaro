import { test, expect } from '@playwright/test'
import { pathToFileURL } from 'node:url'
test('all 300 questions offline, small phone, no early repeat, new cycle', async ({
  page,
}) => {
  test.setTimeout(150000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.setViewportSize({ width: 320, height: 568 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.context().setOffline(true)
  await page.goto(pathToFileURL(process.cwd() + '/dist/index.html').href)
  await page.locator('.sound').click()
  const words = new Set()
  for (let game = 0; game < 12; game++) {
    await page.locator(game ? '.actions .primary' : '.hero').click()
    await page.locator('.question').waitFor()
    for (let i = 0; i < 25; i++) {
      const item = await page.evaluate(() => {
        const word = document.querySelector('.question h1')!.textContent!
        const choices = [
          ...document.querySelectorAll<HTMLButtonElement>('.option'),
        ]
        const elements = [
          ...document.querySelectorAll<HTMLElement>(
            '.option,.option span,.question h1,.category',
          ),
        ]
        const overflow = elements.filter(
          (el) =>
            el.scrollWidth > el.clientWidth + 2 ||
            el.getBoundingClientRect().right > innerWidth + 1,
        )
        choices[0].click()
        return {
          word,
          count: choices.length,
          overflow: overflow.map((el) => el.textContent),
        }
      })
      expect(item.count).toBe(4)
      expect(item.overflow).toEqual([])
      expect(words.has(item.word)).toBe(false)
      words.add(item.word)
      await page
        .locator('.feedback button')
        .evaluate((b: HTMLButtonElement) => b.click())
    }
    await page.locator('.score-ring').waitFor()
  }
  expect(words.size).toBe(300)
  await page.locator('.actions .primary').click()
  await page.locator('.question').waitFor()
  const s = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('sitkvebi.v1')!),
  )
  expect(s.games).toBe(12)
  expect(s.discovered).toHaveLength(300)
  expect(s.seen).toHaveLength(1)
  expect(errors).toEqual([])
})
