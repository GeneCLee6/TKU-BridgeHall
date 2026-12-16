import { localized } from '../lib/i18n.ts'

/**
 * The floating 問手冊 button's words (ask/AskLauncher.tsx). Kept apart from pages/askStrings.ts so
 * the first download (scripts/check-budget.mjs) carries only these few.
 */
export const launcherStrings = localized('launcherStrings', {
  'zh-TW': {
    open: '問手冊',
    openLong: '開啟問手冊（AI 問答）',
    loading: '正在開啟問手冊…',
  },
  en: {
    open: 'Ask',
    openLong: 'Open Ask the handbook (AI)',
    loading: 'Opening Ask the handbook…',
  },
})
