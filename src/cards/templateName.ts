import { lang } from '../lib/i18n.ts'
import type { CardTemplate } from './types.ts'

/** A card template's name in the interface language (the form itself stays in its own language) */
export const templateName = (template: Pick<CardTemplate, 'name' | 'nameZh' | 'nameEn'>) =>
  lang === 'en' ? (template.nameEn ?? template.name) : (template.nameZh ?? template.name)
