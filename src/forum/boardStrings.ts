import { builtinText, localized } from '../lib/i18n.ts'
import { BUILTIN_BOARDS, type Board } from '../lib/forum.ts'

/**
 * The built-in boards' names in both languages (2026-12-15). Officers can rename a board (the
 * forum's 管理); a board that still has its built-in Chinese name shows the English one in the
 * English interface, a renamed or added one the club's own words. The Chinese side is the built-in
 * list itself.
 */
const zh = Object.fromEntries(BUILTIN_BOARDS.map((b) => [b.id, { name: b.name, description: b.description }]))

export const boardStrings = localized('boardStrings', {
  'zh-TW': zh,
  en: {
    news: { name: 'Club news', description: 'Announcements and events from the officers' },
    deals: { name: 'Deals', description: 'Hands you played: bidding and play' },
    systems: { name: 'System questions', description: 'Questions about conventions and the system' },
    chat: { name: 'Chat', description: 'Anything else' },
  },
})

const builtin = (id: string | undefined) => (id ? BUILTIN_BOARDS.find((b) => b.id === id) : undefined)

/** A board's name to show (not to edit): English for an unrenamed built-in board in English */
export const boardName = (board: { id?: string; name: string }) => {
  const original = builtin(board.id)
  return original && boardStrings[original.id] ? builtinText(board.name, original.name, boardStrings[original.id].name) : board.name
}

/** A board's description to show, the same way */
export const boardDescription = (board: Pick<Board, 'id' | 'description'>) => {
  const original = builtin(board.id)
  return original && boardStrings[board.id]
    ? builtinText(board.description, original.description, boardStrings[board.id].description)
    : board.description
}
