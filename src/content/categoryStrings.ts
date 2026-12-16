import { localized } from '../lib/i18n.ts'
import { categories } from './categories.ts'

/**
 * The bundled catalogue groups' names in both languages (2026-12-15). The club can rename a group
 * online (the admin page); a group that still has its bundled Chinese name shows the English one in
 * the English interface, and a renamed one shows the club's words (lib/categories.ts
 * `localizeCategory`). The Chinese side is the bundled list itself.
 */
const zh = Object.fromEntries(categories.map((c) => [c.id, { label: c.label, description: c.description }]))

export const categoryStrings = localized('categoryStrings', {
  'zh-TW': zh,
  en: {
    notrump: { label: 'Notrump openings', description: 'Responses and competition after 1NT and 2NT openings' },
    'suit-openings': { label: 'Suit openings', description: 'Responses and rebids after a suit opening' },
    signals: { label: 'Defensive signals', description: 'Signals in leads, follows and discards on defence' },
    competitive: { label: 'Competitive bidding', description: 'Agreements when they overcall or we overcall' },
    system: {
      label: 'System overview (old handouts)',
      description: 'The 2010 handout "Our system"; where it differs from a convention, the convention counts',
    },
  },
})
