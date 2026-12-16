import { beforeAll, describe, expect, it, vi } from 'vitest'

/**
 * The English interface's words that do not come from a *Strings.ts dictionary (2026-12-15): the
 * Worker's errors, built-in names the club can rename, and the editors' content checks. The
 * language is fixed when lib/i18n.ts loads, so these modules are loaded again in English here.
 */
type Modules = {
  api: typeof import('../../src/lib/api.ts')
  categories: typeof import('../../src/lib/categories.ts')
  categoryStrings: typeof import('../../src/content/categoryStrings.ts')
  bundled: typeof import('../../src/content/categories.ts')
  boards: typeof import('../../src/forum/boardStrings.ts')
  paths: typeof import('../../src/content/pathStrings.ts')
  series: typeof import('../../src/lib/seriesStrings.ts')
  content: typeof import('../../src/lib/content.ts')
  format: typeof import('../../src/lib/format.ts')
  templates: typeof import('../../src/cards/templateName.ts')
}
let m: Modules

beforeAll(async () => {
  window.localStorage.setItem('tku-bridgebook:lang', 'en')
  vi.resetModules()
  m = {
    api: await import('../../src/lib/api.ts'),
    categories: await import('../../src/lib/categories.ts'),
    categoryStrings: await import('../../src/content/categoryStrings.ts'),
    bundled: await import('../../src/content/categories.ts'),
    boards: await import('../../src/forum/boardStrings.ts'),
    paths: await import('../../src/content/pathStrings.ts'),
    series: await import('../../src/lib/seriesStrings.ts'),
    content: await import('../../src/lib/content.ts'),
    format: await import('../../src/lib/format.ts'),
    templates: await import('../../src/cards/templateName.ts'),
  }
  await m.api.tableMessagesReady
}, 60_000)

const CJK = /[一-鿿]/

describe('the English interface', () => {
  it('words the Worker’s errors by code, never in Chinese', () => {
    const { serverMessage } = m.api
    expect(serverMessage({ error: '帳號或密碼錯誤', code: 'badLogin' }, 401)).toBe('Wrong username or password')
    // Parameters fill the English message
    expect(serverMessage({ error: '…', code: 'tournamentTooFew', params: { count: 2, min: 3 } }, 400)).toBe(
      'Only 2 complete entries: at least 3 are needed to start',
    )
    // An unknown code with Chinese words: a sentence for the status instead
    expect(serverMessage({ error: '發生了奇怪的事', code: 'somethingNew' }, 409)).toBe('Someone changed this just now; reload and try again.')
    expect(serverMessage({ error: '不行' }, 403)).toBe('You do not have permission to do that.')
    // English words from the server are kept
    expect(serverMessage({ error: 'unauthorized' }, 401)).toBe('unauthorized')
    expect(serverMessage({}, 502)).toBe('Server error (502); please try again later.')
  })

  it('shows built-in names in English until the club renames them', () => {
    const { localizeCategory } = m.categories
    const notrump = m.bundled.categories[0]
    expect(localizeCategory(notrump, m.bundled.categories, m.categoryStrings.categoryStrings).label).toBe('Notrump openings')
    expect(localizeCategory({ ...notrump, label: '無王' }, m.bundled.categories, m.categoryStrings.categoryStrings).label).toBe('無王')
    expect(m.boards.boardName({ id: 'news', name: '社團公告' })).toBe('Club news')
    expect(m.boards.boardName({ id: 'news', name: '公告欄' })).toBe('公告欄')
    expect(m.boards.boardName({ name: '新板' })).toBe('新板')
    expect(m.paths.pathName({ id: 'from-zero', name: '從零開始' })).toBe('From zero')
    expect(m.series.localizeSeries({ id: 'squeeze', label: '擠牌' }).label).toBe('Squeezes')
    expect(m.templates.templateName({ name: '簡易制度卡（非橋士組用）單面', nameEn: 'CTCBA simple card (non-expert), one-sided' })).toMatch(/^CTCBA/)
    expect(m.templates.templateName({ name: 'WBF Convention Card', nameZh: 'WBF 制度卡' })).toBe('WBF Convention Card')
  })

  it('words the editors’ content checks in English', () => {
    const problems = m.content.conventionProblems({ slug: 'Bad Slug', sections: [{}] }, ['notrump'])
    expect(problems.length).toBeGreaterThan(3)
    expect(problems.filter((p) => CJK.test(p))).toEqual([])
  })

  it('writes short dates the Australian way', () => {
    expect(m.format.formatMonthDay(new Date(2026, 9, 26, 12).getTime())).toBe('26/10')
  })
})
