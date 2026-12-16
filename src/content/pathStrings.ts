import { builtinText, localized } from '../lib/i18n.ts'
import { bundledPaths } from './paths.ts'

/**
 * The bundled learning paths' names in both languages (2026-12-15); a path renamed or added online
 * keeps the club's words. Lesson titles are the conventions' names (content), so they stay as written.
 */
const zh = Object.fromEntries(bundledPaths.map((p) => [p.id, p.name]))

export const pathStrings = localized('pathStrings', {
  'zh-TW': zh,
  en: {
    'from-zero': 'From zero',
  },
})

/** A path's name to show (not to edit) */
export const pathName = (path: { id: string; name: string }) => {
  const original = bundledPaths.find((p) => p.id === path.id)
  return original && pathStrings[path.id] ? builtinText(path.name, original.name, pathStrings[path.id]) : path.name
}
