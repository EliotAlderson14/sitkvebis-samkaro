import { test, expect } from '@playwright/test'
import {
  initial,
  score,
  start,
  advance,
  answer,
  byId,
  right,
  finished,
  question,
  message,
  KEY,
  type State,
} from '../src/game'
import { pathToFileURL } from 'node:url'
const url = pathToFileURL(process.cwd() + '/dist/index.html').href

test('bank, scores, cycles and locking', () => {
  const bank = [...byId.values()]
  expect(bank.length).toBe(300)
  expect(new Set(bank.map((q) => q.word)).size).toBe(300)
  const cats = new Set(bank.map((q) => q.category))
  expect(cats.size).toBe(3)
  for (const c of cats)
    expect(bank.filter((q) => q.category === c)).toHaveLength(100)
  for (const q of bank) {
    expect(new Set(q.answers).size).toBe(4)
    expect(q.answers).toHaveLength(4)
    expect(q.answers.filter((a) => a === q.correct)).toHaveLength(1)
    expect(q.explanation.length).toBeGreaterThan(14)
    expect(q.word).toMatch(/^[ა-ჰ -]+$/)
  }
  const seen = new Set(),
    positions = new Set()
  let s = initial
  for (let g = 0; g < 26; g++) {
    s = start(s)
    expect(s.round).toHaveLength(25)
    expect(new Set(s.round.map((c) => c.id)).size).toBe(25)
    if (seen.size === 300) seen.clear()
    for (let i = 0; i < 25; i++) {
      const c = s.round[i]
      expect(seen.has(c.id)).toBe(false)
      seen.add(c.id)
      expect(s.seen.length).toBe(seen.size)
      const idx = c.options.indexOf(question(c).correct)
      positions.add(idx)
      expect(advance(s)).toBe(s)
      s = answer(s, i < g ? idx : (idx + 1) % 4)
      expect(answer(s, (idx + 2) % 4)).toBe(s)
      expect(right(s.round[i])).toBe(i < g)
      s = advance(s)
    }
    expect(finished(s)).toBe(true)
    expect(score(s)).toBe(g)
    expect(s.best).toBe(g)
    expect(s.games).toBe(g + 1)
    expect(s.view).toBe('result')
    expect(s.discovered.length).toBe(Math.min(300, 25 * (g + 1)))
  }
  expect(positions.size).toBe(4)
  expect(
    [0, 9, 10, 14, 15, 19, 20, 24, 25].map((n) => message(n).split(' ')[0]),
  ).toEqual([
    'სცადე',
    'სცადე',
    'არ',
    'არ',
    'კარგი',
    'კარგი',
    'ყოჩაღ!',
    'ყოჩაღ!',
    'შესანიშნავია!',
  ])
})
test('partial cycle, one to twenty-four unseen words', () => {
  const all = [...byId.keys()]
  for (let tail = 1; tail < 25; tail++) {
    let s = start({ ...initial, seen: all.slice(0, -tail) })
    expect(new Set(s.round.map((c) => c.id)).size).toBe(25)
    expect(
      s.round
        .slice(0, tail)
        .map((c) => c.id)
        .sort(),
    ).toEqual(all.slice(-tail).sort())
    for (let i = 0; i < 25; i++) s = advance(answer(s, 0))
    expect(s.seen).toHaveLength(25 - tail)
  }
})

for (const [width, height, target] of [
  [390, 844, 21],
  [1440, 900, 25],
  [768, 1024, 8],
]) {
  test('complete game at ' + width, async ({ page }, info) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    const read = () =>
      page.evaluate(
        (key) => JSON.parse(localStorage.getItem(key)!) as State,
        KEY,
      )
    const button = (name: string) =>
      page.getByRole('button', { name, exact: true })
    const snap = async (id: string) =>
      page.screenshot({ path: info.outputPath(id + '.png') })
    await page.setViewportSize({ width, height })
    await page.emulateMedia({
      reducedMotion: width === 768 ? 'reduce' : 'no-preference',
    })
    await page.goto(url)
    await expect(page.locator('h1')).toHaveText('სიტყვების სამყარო')
    await page.evaluate(() => document.fonts.ready)
    expect(
      await page.evaluate(() =>
        document.fonts.check(
          '600 18px "Noto Sans Georgian Variable"',
          'ქართული',
        ),
      ),
    ).toBeTruthy()
    await button('ხმა').click()
    await page.reload()
    await expect(button('ხმა')).toHaveAttribute('aria-pressed', 'false')
    await button('ხმა').click()
    await button('თამაშის წესები').click()
    await page.locator('summary').click()
    await expect(page.getByRole('dialog')).toContainText('ქეგლ')
    await page.keyboard.press('Escape')
    await button('თამაშის დაწყება').click()
    await expect(page.locator('.option')).toHaveCount(4)
    const first = await read()
    expect(first.seen).toHaveLength(1)
    for (let i = 0; i < 25; i++) {
      const c = first.round[i],
        q = question(c)
      await expect(page.locator('.question h1')).toHaveText(q.word)
      await expect(page.locator('.panel.quiz')).toContainText(
        'კითხვა ' + (i + 1) + '/25',
      )
      const chosen = (c.options.indexOf(q.correct) + (i >= target ? 1 : 0)) % 4
      if (i === 2) {
        await button('თამაშის წესები').click()
        await page.keyboard.press('2')
        expect((await read()).round[i].pick).toBeUndefined()
        await button('დახურვა').click()
      }
      if (i % 4 === 0) await page.locator('.option').nth(chosen).click()
      else await page.keyboard.press(String(chosen + 1))
      await expect(page.locator('.good')).toContainText(q.correct)
      await expect(page.locator('.bad')).toHaveCount(i >= target ? 1 : 0)
      await expect(page.locator('.option:disabled')).toHaveCount(4)
      await expect(page.locator('.feedback strong')).toHaveText(
        i >= target ? 'არასწორია!' : 'სწორია!',
      )
      await expect(page.locator('.feedback')).toContainText(q.explanation)
      await page.keyboard.press(String(((chosen + 1) % 4) + 1))
      expect((await read()).round[i].pick).toBe(chosen)
      if (i === 4 || i === 24) {
        const saved = await read()
        await page.reload()
        await expect(page.locator('.feedback')).toBeVisible()
        expect(await read()).toEqual(saved)
      }
      if (i === 6) {
        await button('მთავარი').click()
        await button('თამაშის გაგრძელება').click()
        await expect(page.locator('.question h1')).toHaveText(q.word)
        await expect(page.locator('.feedback')).toBeVisible()
      }
      await page.locator('.feedback button').click()
    }
    await expect(page.locator('.score-ring strong')).toHaveText(target + '/25')
    await expect(page.locator('.summary')).toContainText(target * 4 + '%')
    await expect(page.locator('.summary b').nth(1)).toHaveText(
      String(25 - target),
    )
    await expect(page.locator('.result p')).toHaveText(message(target))
    await expect(page.locator('.confetti')).toHaveCount(target >= 20 ? 1 : 0)
    await expect(page.locator('.score-ring')).toHaveCSS('box-shadow', 'none')
    await snap('result')
    await button('პასუხების გადახედვა').click()
    await expect(page.locator('li')).toHaveCount(25)
    const final = await read()
    for (let i = 0; i < 25; i++) {
      const c = final.round[i],
        item = page.locator('li').nth(i)
      await expect(item).toContainText(c.options[c.pick!])
      await expect(item).toContainText(question(c).correct)
      await expect(item).toContainText(question(c).explanation)
    }
    await snap('review')
    await button('შედეგებზე დაბრუნება').click()
    await button('მთავარ გვერდზე დაბრუნება').click()
    await button('სტატისტიკა').click()
    await expect(page.locator('dd')).toHaveText([target + '/25', '1', '25/300'])
    await button('ბოლო შედეგის ნახვა').click()
    await button('თავიდან თამაში').click()
    await expect(page.locator('.option')).toHaveCount(4)
    const restart = await read()
    expect(restart.round.every((c) => !final.seen.includes(c.id))).toBeTruthy()
    expect(restart.discovered.length).toBe(26)
    expect(restart.games).toBe(1)
    expect(score(restart)).toBe(0)
    expect(errors).toEqual([])
  })
}
