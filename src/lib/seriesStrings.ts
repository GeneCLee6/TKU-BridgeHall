import { builtinText, localized } from './i18n.ts'
import type { ArticleSeries } from '../types/article.ts'
import { BUILTIN_SERIES } from './series.ts'

/**
 * The built-in library series' names in both languages (2026-12-15); a series renamed or added
 * online keeps the club's words. Only for showing: the admin page edits the list itself.
 */
const zh = Object.fromEntries(BUILTIN_SERIES.map((s) => [s.id, s.label]))

export const seriesStrings = localized('seriesStrings', {
  'zh-TW': zh,
  en: {
    'declarer-play': 'Declarer play',
    squeeze: 'Squeezes',
    defence: 'Defence',
    'bidding-theory': 'Bidding theory',
    'club-lessons': 'Club lessons',
    'club-history': 'Club history',
  },
})

/** A series as shown, in the interface language while it has its built-in name */
export function localizeSeries<T extends Pick<ArticleSeries, 'id' | 'label'>>(series: T): T {
  const original = BUILTIN_SERIES.find((s) => s.id === series.id)
  const en = seriesStrings[series.id]
  return original && en ? { ...series, label: builtinText(series.label, original.label, en) } : series
}
