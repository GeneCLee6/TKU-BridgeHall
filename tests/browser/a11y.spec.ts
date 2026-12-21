import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { DESKTOP, open, PHONE, serve, styles } from './fixtures.ts'

/**
 * Accessibility regression (e9-t13, AC-9.7). axe (WCAG 2.1 A and AA, colour contrast included) on
 * the new pages: home, a convention page, the whole book, 個人設定, 卡片總覽 and the phone toolbar
 * with its drawer and panel open; the convention page and the home page in each of the six styles,
 * light and dark, as the contrast check on real pages (tests/styles/tokens.test.ts checks the
 * token pairs). Then keyboard walks through the header, 閱讀設定 and the toolbar.
 */

async function audit(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  const summary = violations.map((v) => ({
    rule: v.id,
    impact: v.impact,
    nodes: v.nodes.slice(0, 5).map((n) => `${n.target.join(' ')}: ${n.failureSummary?.split('\n')[1]?.trim() ?? ''}`),
  }))
  expect(summary).toEqual([])
}

const pages = [
  { name: 'home', path: '/' },
  { name: 'convention', path: '/c/fixture-alpha' },
  { name: 'book', path: '/book' },
  { name: 'settings', path: '/settings' },
  { name: 'forum', path: '/forum' },
  { name: 'forum-search', path: '/forum/search?q=1NT' },
  { name: 'lesson', path: '/learn/from-zero/lesson-1' },
]

test.describe('axe', () => {
  for (const { name, path } of pages)
    for (const [sizeName, size] of [
      ['desktop', DESKTOP],
      ['phone', PHONE],
    ] as const)
      test(`${name} · ${sizeName}`, async ({ page }) => {
        await open(page, path, size, { theme: 'light' })
        await audit(page)
      })

  // What a signed-out visitor gets for any address (2026-10-29)
  for (const [sizeName, size] of [
    ['desktop', DESKTOP],
    ['phone', PHONE],
  ] as const)
    test(`login · ${sizeName}`, async ({ page }) => {
      await open(page, '/c/fixture-alpha', size, { theme: 'light' }, true)
      await expect(page).toHaveURL(/\/login\?next=%2Fc%2Ffixture-alpha$/)
      await audit(page)
    })

  for (const style of styles)
    for (const theme of ['light', 'dark'] as const) {
      test(`${style} · ${theme} · convention`, async ({ page }) => {
        await open(page, '/c/fixture-alpha', DESKTOP, { style, theme })
        await audit(page)
      })
      test(`${style} · ${theme} · home`, async ({ page }) => {
        await open(page, '/', DESKTOP, { style, theme })
        await audit(page)
      })
    }

  // 練習 (e6-t02, e6-t03): the settings, then a question answered with its source table
  for (const [sizeName, size] of [
    ['desktop', DESKTOP],
    ['phone', PHONE],
  ] as const)
    test(`practice · ${sizeName}`, async ({ page }) => {
      await open(page, '/practice?c=fixture-alpha', size, { theme: 'light' })
      await page.getByRole('button', { name: '開始練習' }).waitFor()
      await audit(page)
      // fixture-alpha also has a call question, answered on a bidding box: ask meanings only
      await page.getByRole('combobox', { name: /^題型/ }).selectOption('meaning')
      await page.getByRole('button', { name: '開始練習' }).click()
      await page.getByRole('list', { name: '選項' }).getByRole('button').first().click()
      await page.getByRole('link', { name: '去讀原文' }).waitFor()
      await audit(page)
    })

  test('卡片總覽 with a preview open', async ({ page }) => {
    await open(page, '/', DESKTOP, { layout: 'cards', theme: 'light' })
    await audit(page)
    await page.getByRole('button', { name: /^測試特約甲/ }).first().click()
    await audit(page)
  })

  test('卡片總覽 · phone, dark', async ({ page }) => {
    await open(page, '/', PHONE, { layout: 'cards', theme: 'dark' })
    await audit(page)
  })

  // 問手冊's floating button and panel (E12, 2026-12-15), on a convention, light and dark
  for (const [sizeName, size] of [
    ['desktop', DESKTOP],
    ['phone', PHONE],
  ] as const)
    for (const theme of ['light', 'dark'] as const)
      test(`ask panel · ${sizeName} · ${theme}`, async ({ page }) => {
        await open(page, '/c/fixture-alpha', size, { theme })
        await page.route('**/api/rag', (route) =>
          route.fulfill({ json: { configured: true, model: 'm', quota: { limit: 10, used: 3, remaining: 7 }, budgetSpent: false, maxQuestionLength: 300 } }),
        )
        await audit(page)
        await page.getByRole('button', { name: /^開啟問手冊/ }).click()
        const dialog = page.getByRole('dialog', { name: '問手冊' })
        await expect(dialog.getByText('今天還剩 7 題（共 10 題）')).toBeVisible()
        await expect(dialog.getByRole('textbox', { name: '你的問題' })).toBeFocused()
        await audit(page)
        await page.keyboard.press('Escape')
        await expect(dialog).toHaveCount(0)
        await expect(page.getByRole('button', { name: /^開啟問手冊/ })).toBeFocused()
      })

  test('phone toolbar: the catalogue drawer and 閱讀設定', async ({ page }) => {
    await open(page, '/c/fixture-alpha', PHONE, { theme: 'light' })
    const toolbar = page.getByRole('navigation', { name: '工具列' })
    await toolbar.getByRole('button', { name: '目錄' }).click()
    await expect(page.locator('#catalogue')).toBeVisible()
    await audit(page)
    await toolbar.getByRole('button', { name: '目錄' }).click()
    await toolbar.getByRole('button', { name: '閱讀設定' }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await audit(page)
  })
})

test.describe('keyboard', () => {
  test('the first Tab reaches 「跳到主要內容」, which moves the focus to the page', async ({ page }) => {
    await open(page, '/', DESKTOP, { theme: 'light' })
    await page.keyboard.press('Tab')
    const skip = page.getByRole('link', { name: '跳到主要內容' })
    await expect(skip).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/#/)
  })

  test('閱讀設定 opens with the keyboard, Esc closes it and the focus goes back', async ({ page }) => {
    await open(page, '/c/fixture-alpha', DESKTOP, { theme: 'light' })
    const button = page.getByRole('button', { name: '閱讀設定' }).first()
    await button.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(button).toBeFocused()
  })

  test('every control on the convention page is reachable by Tab and shows its focus', async ({ page }) => {
    await open(page, '/c/fixture-alpha', DESKTOP, { theme: 'light' })
    const seen = new Set<string>()
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab')
      const focused = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null
        if (!el || el === document.body) return null
        const style = getComputedStyle(el)
        const ring = style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0
        return { key: `${el.tagName}:${el.textContent?.slice(0, 30)}:${el.getAttribute('aria-label') ?? ''}`, ring, shadow: style.boxShadow }
      })
      // A short page runs out of stops: the focus leaves it (the browser's own controls) and the walk ends
      if (!focused) break
      expect(focused!.ring || focused!.shadow !== 'none', `${focused!.key} shows no focus`).toBe(true)
      seen.add(focused!.key)
    }
    // The header, the catalogue and the page's own controls: many distinct stops, no trap
    expect(seen.size).toBeGreaterThan(15)
  })

  test('the phone toolbar works from the keyboard', async ({ page }) => {
    await open(page, '/c/fixture-alpha', PHONE, { theme: 'light' })
    const catalogue = page.getByRole('navigation', { name: '工具列' }).getByRole('button', { name: '目錄' })
    await catalogue.focus()
    await page.keyboard.press('Enter')
    await expect(catalogue).toHaveAttribute('aria-expanded', 'true')
    await expect(page.locator('#catalogue')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(catalogue).toHaveAttribute('aria-expanded', 'false')
    await expect(catalogue).toBeFocused()
  })
})

/** The CJK body font draws the mask dot one em wide, so a typed password looked spaced out */
test('login · the dots of a password sit close together', async ({ page }) => {
  await page.setViewportSize(DESKTOP)
  await serve(page, true)
  await page.goto('/login')
  const field = page.locator('input[type="password"]')
  await field.fill('abcdefghijkl')
  await page.evaluate(() => document.fonts.ready)
  const emPerDot = await field.evaluate((el: HTMLInputElement) => {
    el.style.cssText = 'field-sizing: content; position: absolute; width: auto; min-width: 0; padding: 0; border: 0'
    return el.getBoundingClientRect().width / el.value.length / parseFloat(getComputedStyle(el).fontSize)
  })
  expect(emPerDot).toBeLessThan(0.7)
})

/**
 * The English interface (2026-12-14, lib/i18n.ts): ?lang=en switches it whatever the browser's
 * language; the login page is what a first-time visitor sees, so it is audited signed out too.
 */
test.describe('English', () => {
  for (const [sizeName, size] of [
    ['desktop', DESKTOP],
    ['phone', PHONE],
  ] as const) {
    test(`login · ${sizeName}`, async ({ page }) => {
      await page.setViewportSize(size)
      await serve(page, true)
      await page.goto('/login?lang=en')
      await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible()
      await expect(page.locator('html')).toHaveAttribute('lang', 'en')
      await expect(page.getByText("The TKU Bridge Club's members' handbook")).toBeVisible()
      // The longer note on what the site is stays folded under 'What is this?' until asked for
      await page.getByText('What is this?').click()
      await expect(page.getByText(/members-only online handbook of the Tamkang University Bridge Club/)).toBeVisible()
      // Nothing Chinese in the English page apart from the switch's 中, which names the other language
      expect((await page.locator('main').innerText()).match(/[\u4e00-\u9fff]/)).toBeNull()
      await expect(page.getByRole('banner')).not.toContainText('淡江橋館')
      await audit(page)
    })

    test(`home · ${sizeName}`, async ({ page }) => {
      await page.setViewportSize(size)
      await serve(page, false)
      await page.goto('/?lang=en')
      await expect(page.getByText('First time here? Start with this')).toBeVisible()
      await page.waitForLoadState('networkidle')
      await audit(page)
    })
  }

  test('the EN / 中 switch keeps the choice', async ({ page }) => {
    await page.setViewportSize(DESKTOP)
    await serve(page, true)
    await page.goto('/login')
    await expect(page.getByRole('heading', { level: 1, name: '登入' })).toBeVisible()
    await page.getByRole('link', { name: 'EN', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible()
    // Saved: without ?lang= the page stays in English
    await page.goto('/login')
    await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible()
    await page.getByRole('link', { name: '中', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: '登入' })).toBeVisible()
  })
})
