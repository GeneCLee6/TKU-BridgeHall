import { useSyncExternalStore } from 'react'
import { api, ApiError } from '../lib/api.ts'
import { lang } from '../lib/i18n.ts'
import type { AskLang, RagAnswerResponse, RagErrorCode, RagStatus } from '../lib/rag/types.ts'

/**
 * 問手冊's conversation (E12, 2026-12-15): the questions asked in this tab, shared by the floating
 * panel (ask/AskLauncher.tsx) and the full page (/ask), so it stays while the reader moves between
 * pages. Kept in sessionStorage too, because switching the interface language reloads the page
 * (lib/i18n.ts): after the reload every question shows its answer in the new language, from the
 * turn if it was fetched before, otherwise asked again in that language. The server does not count
 * such a repeat against the member's quota (api/_rag/handler.ts) but still holds it to the day's
 * budget. Each question stays independent (no multi-turn context, docs/PRD/e12-handbook-qa.md).
 */

/** The convention open on the page when the question was asked: retrieval leans on it */
export interface AskContext {
  slug: string
  title: string
}

/** Why a turn has no answer in a language: a server error code, or a network failure */
export type AskFailure = RagErrorCode | 'other'

export interface AskTurn {
  id: string
  question: string
  context?: AskContext
  /** Answers by language: the one the question was asked in, and any fetched after a switch */
  answers: Partial<Record<AskLang, RagAnswerResponse>>
  failures: Partial<Record<AskLang, AskFailure>>
  /** The language being fetched now */
  pending?: AskLang
}

export interface AskState {
  turns: AskTurn[]
  /** undefined while loading, null when it could not be fetched */
  status: RagStatus | null | undefined
  /** The floating panel is open */
  open: boolean
  /** The question box's text, kept with the panel */
  draft: string
}

const KEY = 'tku-bridgebook:ask'
/** A long conversation keeps its latest questions */
const MAX_TURNS = 20

const storage = (): Storage | undefined => {
  try {
    return typeof window === 'undefined' ? undefined : window.sessionStorage
  } catch {
    return undefined
  }
}

function restore(): Pick<AskState, 'turns' | 'open' | 'draft'> {
  try {
    const saved = JSON.parse(storage()?.getItem(KEY) ?? 'null') as Partial<AskState> | null
    if (!saved || !Array.isArray(saved.turns)) return { turns: [], open: false, draft: '' }
    // A question cut off by the reload is asked again below (`resume`)
    const turns = saved.turns.map((turn) => ({ ...turn, pending: undefined }))
    return { turns, open: Boolean(saved.open), draft: typeof saved.draft === 'string' ? saved.draft : '' }
  } catch {
    return { turns: [], open: false, draft: '' }
  }
}

let state: AskState = { ...restore(), status: undefined }
const listeners = new Set<() => void>()

function set(next: Partial<AskState>) {
  state = { ...state, ...next }
  try {
    const { turns, open, draft } = state
    storage()?.setItem(KEY, JSON.stringify({ turns, open, draft }))
  } catch {
    // Not kept for a reload; the conversation still works in this page load
  }
  listeners.forEach((listener) => listener())
}

const updateTurn = (id: string, change: (turn: AskTurn) => AskTurn) =>
  set({ turns: state.turns.map((turn) => (turn.id === id ? change(turn) : turn)) })

const failureOf = (error: unknown): AskFailure => (error instanceof ApiError && error.code ? (error.code as RagErrorCode) : 'other')

let statusLoading: Promise<void> | undefined

/** Fetches how many questions are left today, once per page load (`force` after an answer elsewhere) */
export function loadAskStatus(force = false): Promise<void> {
  if (!statusLoading || force)
    statusLoading = api.rag.status().then(
      (status) => set({ status }),
      () => set({ status: null }),
    )
  return statusLoading
}

/** Asks `turn`'s question in `language`, and keeps the answer or why there is none */
async function fetchAnswer(id: string, language: AskLang) {
  const turn = state.turns.find((t) => t.id === id)
  if (!turn || turn.pending) return
  updateTurn(id, (t) => ({ ...t, pending: language, failures: { ...t.failures, [language]: undefined } }))
  try {
    const response = await api.rag.ask(turn.question, language, turn.context?.slug)
    updateTurn(id, (t) => ({ ...t, pending: undefined, answers: { ...t.answers, [language]: response } }))
    if (state.status) set({ status: { ...state.status, quota: response.quota } })
  } catch (error) {
    const failure = failureOf(error)
    updateTurn(id, (t) => ({ ...t, pending: undefined, failures: { ...t.failures, [language]: failure } }))
    if (state.status && failure === 'quota_exceeded')
      set({ status: { ...state.status, quota: { ...state.status.quota, remaining: 0 } } })
    if (state.status && failure === 'budget_spent') set({ status: { ...state.status, budgetSpent: true } })
  }
}

export const askActions = {
  ask(question: string, context?: AskContext) {
    const text = question.trim()
    if (!text || state.turns.some((t) => t.pending)) return
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
    set({ turns: [...state.turns, { id, question: text, context, answers: {}, failures: {} }].slice(-MAX_TURNS), draft: '' })
    void fetchAnswer(id, lang)
  },
  /** Asks a failed question again */
  retry(id: string) {
    void fetchAnswer(id, lang)
  },
  setDraft(draft: string) {
    set({ draft })
  },
  setOpen(open: boolean) {
    set({ open })
  },
  clear() {
    set({ turns: [] })
  },
}

let resumed = false

/**
 * After a reload in the other language: every question without an answer in this language is asked
 * again, one at a time (each is free for the member's quota, and the budget is checked each time).
 * Failed ones are left for the reader's 「再試一次」.
 */
export async function resumeAskSession(): Promise<void> {
  if (resumed) return
  resumed = true
  for (const turn of state.turns) {
    if (!turn.answers[lang] && !turn.failures[lang]) await fetchAnswer(turn.id, lang)
  }
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The conversation, its quota and the panel's state */
export const useAskSession = (): AskState => useSyncExternalStore(subscribe, () => state, () => state)

/** For tests: forget the status, and the conversation unless `reload` (then it is read back, as after a reload) */
export function resetAskSession({ reload = false } = {}) {
  resumed = false
  statusLoading = undefined
  if (!reload)
    try {
      storage()?.removeItem(KEY)
    } catch {
      // nothing kept
    }
  state = { ...restore(), status: undefined }
  listeners.forEach((listener) => listener())
}

/** The answer language of this page load: the interface's (lib/i18n.ts) */
export const askLang: AskLang = lang
