import { describe, expect, it } from 'vitest'
import { askStrings } from '../../src/pages/askStrings.ts'
import { dictionaries, htmlLang, lang, langOfBrowser, resolveLang } from '../../src/lib/i18n.ts'

// Every module with interface words: importing them registers their dictionaries (localized())
const modules = import.meta.glob(['../../src/**/*Strings.ts', '../../src/strings*.ts', '../../src/glossary/strings.ts'], {
  eager: true,
})

describe('interface language (lib/i18n.ts)', () => {
  it('takes ?lang= first and saves it, then the saved choice, then the browser', () => {
    expect(resolveLang({ param: 'en', saved: 'zh-TW', browser: ['zh-TW'] })).toEqual({ lang: 'en', save: true })
    expect(resolveLang({ param: 'zh-TW', saved: null, browser: ['en-AU'] })).toEqual({ lang: 'zh-TW', save: true })
    // Already the saved choice: nothing to write
    expect(resolveLang({ param: 'en', saved: 'en', browser: ['zh-TW'] })).toEqual({ lang: 'en', save: false })
    expect(resolveLang({ param: null, saved: 'en', browser: ['zh-TW'] })).toEqual({ lang: 'en', save: false })
    expect(resolveLang({ param: null, saved: 'zh-TW', browser: ['en-US'] })).toEqual({ lang: 'zh-TW', save: false })
    expect(resolveLang({ param: null, saved: null, browser: ['en-US'] })).toEqual({ lang: 'en', save: false })
    expect(resolveLang({ param: null, saved: null, browser: ['zh-TW', 'en'] })).toEqual({ lang: 'zh-TW', save: false })
  })

  it('ignores a ?lang= or saved value it does not know', () => {
    expect(resolveLang({ param: 'fr', saved: 'de', browser: ['zh-HK'] })).toEqual({ lang: 'zh-TW', save: false })
    expect(resolveLang({ param: '', saved: undefined, browser: [] })).toEqual({ lang: 'en', save: false })
  })

  it('reads any zh-* browser language as Chinese and anything else as English', () => {
    for (const l of ['zh', 'zh-TW', 'zh-Hant', 'zh-CN', 'ZH-hk']) expect(langOfBrowser([l])).toBe('zh-TW')
    for (const l of ['en-AU', 'en', 'ja-JP', 'fr', 'zhx']) expect(langOfBrowser([l])).toBe('en')
    expect(langOfBrowser(['', 'zh-TW'])).toBe('zh-TW')
  })

  it('sets <html lang> for the language of the page load', () => {
    // tests/lang.ts saves Chinese before anything loads
    expect(lang).toBe('zh-TW')
    expect(document.documentElement.lang).toBe(htmlLang('zh-TW'))
    expect(htmlLang('en')).toBe('en')
  })
})

type Shape = string | { [key: string]: Shape }

/** The keys and kinds of a dictionary, with functions as their arity */
function shape(value: unknown): Shape {
  if (typeof value === 'function') return `function/${value.length}`
  if (Array.isArray(value)) return Object.fromEntries(value.map((v, i) => [String(i), shape(v)]))
  if (value && typeof value === 'object')
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v)]))
  return typeof value
}

/** Every string (and function source) in a dictionary, with its path */
function* texts(value: unknown, path: string): Generator<[string, string]> {
  if (typeof value === 'string') yield [path, value]
  else if (typeof value === 'function') yield [path, value.toString()]
  else if (value && typeof value === 'object')
    for (const [k, v] of Object.entries(value)) yield* texts(v, `${path}.${k}`)
}

const CJK = /[\u4e00-\u9fff]/
/** English copy that has to quote Chinese: the other language's own name, and text the parser reads */
const CHINESE_ON_PURPOSE = new Set([
  'askStrings.languageNames.zh-TW',
  'cardStrings.notesTitle.zh',
  'practiceStrings.fixesPage.bankReasons.noAuction',
  'strings.language',
  'editorStrings.rulesHint',
  'ebookStrings.fields.authors',
])

describe('dictionaries', () => {
  const all: Record<string, { 'zh-TW': unknown; en: unknown }> = { ...dictionaries, askStrings: { 'zh-TW': askStrings['zh-TW'], en: askStrings.en } }

  it('finds every strings module', () => {
    expect(Object.keys(modules).length).toBeGreaterThanOrEqual(25)
    expect(Object.keys(all).length).toBeGreaterThanOrEqual(27)
  })

  it.each(Object.keys(all))('%s has the same keys in both languages', (name) => {
    expect(shape(all[name].en)).toEqual(shape(all[name]['zh-TW']))
  })

  it.each(Object.keys(all))('%s has no Chinese left in English', (name) => {
    const left = [...texts(all[name].en, name)].filter(([path, text]) => CJK.test(text) && !CHINESE_ON_PURPOSE.has(path))
    expect(left.map(([path]) => path)).toEqual([])
  })
})
