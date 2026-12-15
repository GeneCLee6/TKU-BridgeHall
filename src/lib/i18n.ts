/**
 * The site's interface language (2026-12-14): Traditional Chinese or English. The handbook's own
 * content stays as written (Chinese); only the interface's words change. Every *Strings.ts module
 * keeps both dictionaries and hands its pages the one for `lang` (`localized`).
 *
 * The language is fixed for a page load: it is worked out once, before any page renders, from
 * `?lang=en` / `?lang=zh-TW` in the address (saved as the reader's choice), else the saved choice,
 * else the browser's language (any zh-* reads Chinese, anything else English). Switching language
 * saves the choice and reloads the page (`switchLang`), so module-level copy never goes stale.
 */
export const LANGS = ['zh-TW', 'en'] as const
export type Lang = (typeof LANGS)[number]

/** Kept with the reader's other settings; the prefix is the old name's, on purpose (CLAUDE.md) */
export const LANG_KEY = 'tku-bridgebook:lang'
export const LANG_PARAM = 'lang'

export const isLang = (value: unknown): value is Lang => LANGS.includes(value as Lang)

/** `zh`, `zh-TW`, `zh-Hant`, `zh-CN`…: Chinese; anything else English */
export const langOfBrowser = (languages: readonly string[]): Lang => {
  const first = languages.find((l) => l.trim())
  return first && /^zh\b/i.test(first) ? 'zh-TW' : 'en'
}

/** The address's ?lang= wins (and is saved), then the saved choice, then the browser */
export function resolveLang({
  param,
  saved,
  browser,
}: {
  param: string | null | undefined
  saved: string | null | undefined
  browser: readonly string[]
}): { lang: Lang; save: boolean } {
  if (isLang(param)) return { lang: param, save: param !== saved }
  if (isLang(saved)) return { lang: saved, save: false }
  return { lang: langOfBrowser(browser), save: false }
}

/**
 * The little of the browser this needs, typed here: scripts and the server functions also load
 * the strings modules (through lib/search.ts and others) and are compiled without the DOM types.
 */
interface Browser {
  location: { search: string; href: string; replace(url: string): void }
  localStorage: { getItem(key: string): string | null; setItem(key: string, value: string): void }
  navigator: { language?: string; languages?: readonly string[] }
  document: { documentElement: { lang: string } }
}

const browser = (): Browser | undefined => (globalThis as { window?: Browser }).window

const readSaved = (): string | null => {
  try {
    return browser()?.localStorage.getItem(LANG_KEY) ?? null
  } catch {
    // Storage can be blocked; the browser's language still works
    return null
  }
}

const save = (value: Lang): boolean => {
  try {
    browser()?.localStorage.setItem(LANG_KEY, value)
    return readSaved() === value
  } catch {
    return false
  }
}

/** The value for <html lang> */
export const htmlLang = (l: Lang) => (l === 'en' ? 'en' : 'zh-Hant-TW')

function detect(): Lang {
  const w = browser()
  // Scripts and server code run without a browser: the site's original language
  if (!w) return 'zh-TW'
  const param = new URLSearchParams(w.location.search).get(LANG_PARAM)
  const { languages, language } = w.navigator
  const found = resolveLang({
    param,
    saved: readSaved(),
    browser: languages?.length ? languages : [language ?? ''],
  })
  if (found.save) save(found.lang)
  w.document.documentElement.lang = htmlLang(found.lang)
  return found.lang
}

/** The language of this page load */
export const lang: Lang = detect()

/** Saves the reader's choice and reloads the page in it (dropping a ?lang= that would win again) */
export function switchLang(next: Lang) {
  const w = browser()
  if (!w) return
  const url = new URL(w.location.href)
  // Without storage the address carries the choice instead
  if (save(next)) url.searchParams.delete(LANG_PARAM)
  else url.searchParams.set(LANG_PARAM, next)
  w.location.replace(url.toString())
}

/**
 * The English dictionary's type: the Chinese one's shape with every literal widened, so `as const`
 * copy can be given in another language but no key can be missing or extra.
 */
export type Widen<T> = T extends string
  ? string
  : T extends number
    ? number
    : T extends boolean
      ? boolean
      : T extends (...args: infer A) => infer R
        ? (...args: A) => Widen<R>
        : T extends object
          ? { -readonly [K in keyof T]: Widen<T[K]> }
          : T

/** Every dictionary pair, by module name, for the parity test (tests/lib/i18n.test.ts) */
export const dictionaries: Record<string, { 'zh-TW': unknown; en: unknown }> = {}

/** The dictionary for this page load's language; registers the pair for the parity test */
export function localized<T>(name: string, pair: { 'zh-TW': T; en: Widen<T> }): Widen<T> {
  dictionaries[name] = pair
  return (lang === 'en' ? pair.en : pair['zh-TW']) as Widen<T>
}

/** A one-off pair of words outside a *Strings.ts module */
export const pick = <T>(zh: T, en: T): T => (lang === 'en' ? en : zh)

/** Locale for Intl formatting */
export const intlLocale = lang === 'en' ? 'en-AU' : 'zh-TW'

/** Punctuation that joins interface words: full-width in Chinese, spaced ASCII in English */
export const punct = pick(
  { colon: '：', open: '（', close: '）', list: '、', dot: '・', slash: '／', plus: '＋' },
  { colon: ': ', open: ' (', close: ')', list: ', ', dot: ' · ', slash: ' / ', plus: ' + ' },
)
