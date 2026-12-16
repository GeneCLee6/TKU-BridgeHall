import { expect, test, type Page } from '@playwright/test'
import { bundledPaths } from '../../src/content/paths.ts'
import { glossary } from '../../src/content/glossary.ts'
import { ctcbaSimple } from '../../src/cards/templates/ctcba-simple.ts'
import { ctcbaSimple2p } from '../../src/cards/templates/ctcba-simple-2p.ts'
import { references } from '../../src/content/references.ts'
import { conventions } from '../fixtures/content.ts'
import { DESKTOP, MEMBERS, PHONE, POSTS, serve } from './fixtures.ts'

/**
 * The English interface is complete (2026-12-15): every page, opened in English as the fixture
 * member (an admin, so the officers' pages are walked too), has no Chinese left in its words —
 * text, accessible names, titles and placeholders — outside what is content on purpose:
 *
 * the handbook's own text (the made-up conventions, the bundled glossary, lesson titles, which are
 * convention names, the outside references' own titles), what members wrote (the fixtures' posts,
 * comments, names and team) and the convention card forms, which are printed in their own language.
 * A text passes when it is part of that content or has no Chinese left once the content in it is
 * taken out (「Copy link: 前言（測試）」). Built-in names the club can change online (catalogue
 * groups, boards, learning paths) are interface words until renamed, so they must be English here.
 *
 * The dictionaries themselves are checked in tests/lib/i18n.test.ts; this finds the words that do
 * not come from them.
 */

const ADMIN = { id: 'reader', username: 'reader', admin: true, permissions: ['edit', 'review', 'import'], profile: { displayName: 'Reader' } }
const NOW = new Date('2026-10-28T12:00:00+08:00').getTime()

/** What the pages below read beyond the shared fixtures: a post with comments, a team, the officers' lists */
async function more(page: Page) {
  const post = {
    id: 'p3', boardId: 'deals', authorId: 'bob', title: '今天社課這副 4♠ 怎麼做？', createdAt: NOW - 7_200_000,
    blocks: [{ kind: 'paragraph', text: '西家首攻 ♥K，你會怎麼做？' }], reactions: { '👍': ['reader'] }, commentCount: 1, tags: ['防守'],
  }
  const json: Record<string, unknown> = {
    '/api/me': { user: ADMIN },
    '/api/forum/posts/p3': { post, comments: [{ id: 'c1', postId: 'p3', authorId: 'bob', blocks: [{ kind: 'paragraph', text: '先忍讓一次。' }], createdAt: NOW - 3_600_000, reactions: {} }] },
    '/api/forum/tags': { tags: [{ tag: '防守', count: 3 }] },
    '/api/club/teams': { teams: [{ id: 't1', name: '淡江一隊', captainId: 'reader', memberIds: ['reader', 'bob'], profileId: 'team-t1', createdAt: NOW - 86_400_000 }] },
    '/api/club/pairs': { pairs: [] },
    '/api/admin/users': { users: [{ id: 'bob', username: 'bob', admin: false, permissions: [], createdAt: NOW - 86_400_000 }] },
    '/api/admin/applications': { applications: [] },
    '/api/rag': { configured: true, model: 'm', quota: { limit: 10, used: 3, remaining: 7 }, budgetSpent: false, maxQuestionLength: 300 },
  }
  await page.route(/\/api\/(me|forum\/posts\/p3|forum\/tags|club\/teams|club\/pairs|admin\/users|admin\/applications|rag)(\?.*)?$/, (route) =>
    route.fulfill({ json: json[new URL(route.request().url()).pathname] }),
  )
}

/** Every string with Chinese in `value`, however deep */
function chinese(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') {
    if (/[\u4e00-\u9fff]/.test(value)) out.push(value)
  } else if (Array.isArray(value)) for (const v of value) chinese(v, out)
  else if (value && typeof value === 'object') for (const v of Object.values(value)) chinese(v, out)
  return out
}

const CONTENT = [
  ...new Set(
    chinese([
      conventions,
      glossary,
      references.map((r) => r.title),
      bundledPaths.map((p) => p.lessons.map((l) => l.title)),
      POSTS,
      MEMBERS,
      ctcbaSimple,
      ctcbaSimple2p,
      // A language's own name for itself, as the language switches show it
      ['中文'],
      ['今天社課這副 4♠ 怎麼做？', '西家首攻 ♥K，你會怎麼做？', '先忍讓一次。', '防守', '淡江一隊'],
    ]),
  ),
].sort((a, b) => b.length - a.length)

/** Chinese outside content: each as `where: text` */
async function leftovers(page: Page): Promise<string[]> {
  return page.evaluate((content) => {
    const CJK = /[\u3000-\u303f\u4e00-\u9fff\uff01-\uff5e]/
    const joined = content.join('\n')
    /** Part of the content, or nothing Chinese left once the content in it is taken out */
    const isContent = (text: string) => {
      if (joined.includes(text)) return true
      let rest = text
      for (const c of content) if (rest.includes(c)) rest = rest.split(c).join(' ')
      return !CJK.test(rest)
    }
    const marked = (el: Element) => Boolean(el.closest('[lang^="zh"], [data-user-content]'))
    const where = (el: Element) => {
      const named = el.closest('main, header, nav, aside, footer, [role="dialog"]')
      return `${named ? named.tagName.toLowerCase() + (named.getAttribute('aria-label') ? `[${named.getAttribute('aria-label')}]` : '') : 'body'} ${el.tagName.toLowerCase()}`
    }
    const found: string[] = []
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node.parentElement
      const text = node.textContent?.trim()
      if (!el || !text || !CJK.test(text) || marked(el) || isContent(text) || el.closest('script, style, [hidden]')) continue
      found.push(`${where(el)}: ${text.slice(0, 60)}`)
    }
    for (const el of document.querySelectorAll('[aria-label], [title], [placeholder], [alt]'))
      for (const attr of ['aria-label', 'title', 'placeholder', 'alt']) {
        const value = el.getAttribute(attr)
        if (value && CJK.test(value) && !marked(el) && !isContent(value)) found.push(`${where(el)} @${attr}: ${value.slice(0, 60)}`)
      }
    if (CJK.test(document.title) && !isContent(document.title)) found.push(`title: ${document.title}`)
    return [...new Set(found)]
  }, CONTENT)
}

const PAGES = [
  '/',
  '/c/fixture-alpha',
  '/book',
  '/library',
  '/glossary',
  '/learn',
  '/learn/from-zero',
  '/learn/from-zero/lesson-1',
  '/practice',
  '/practice/scores',
  '/forum',
  '/forum/deals',
  '/forum/p/p3',
  '/forum/new',
  '/forum/search?q=1NT',
  '/forum/manage',
  '/teams',
  '/account',
  '/settings',
  '/admin',
  '/ask',
  '/cards/club',
  '/no-such-page',
]

test.describe('English interface has no Chinese outside content', () => {
  for (const path of PAGES)
    for (const [sizeName, size] of [
      ['desktop', DESKTOP],
      ['phone', PHONE],
    ] as const)
      test(`${path} · ${sizeName}`, async ({ page }) => {
        await page.setViewportSize(size)
        await page.clock.setFixedTime(new Date(NOW))
        await page.addInitScript(() => window.localStorage.setItem('tku-bridgebook:prefs', JSON.stringify({ theme: 'light' })))
        await serve(page, false)
        await more(page)
        await page.goto(`${path}${path.includes('?') ? '&' : '?'}lang=en`)
        await expect(page.locator('html')).toHaveAttribute('lang', 'en')
        await page.waitForLoadState('networkidle')
        await expect(page.getByText('Loading…')).toHaveCount(0)
        await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
        expect(await leftovers(page)).toEqual([])
      })

  test('the login page, signed out', async ({ page }) => {
    await serve(page, true)
    await page.goto('/login?lang=en')
    await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible()
    expect(await leftovers(page)).toEqual([])
  })

  test('the Ask panel', async ({ page }) => {
    await page.setViewportSize(DESKTOP)
    await serve(page, false)
    await more(page)
    await page.goto('/c/fixture-alpha?lang=en')
    await page.waitForLoadState('networkidle')
    const launcher = page.locator('[data-ask-launcher]')
    test.skip((await launcher.count()) === 0, 'no floating Ask button on this branch')
    await launcher.click()
    await expect(page.getByRole('dialog')).toBeVisible()
    expect(await leftovers(page)).toEqual([])
  })
})
