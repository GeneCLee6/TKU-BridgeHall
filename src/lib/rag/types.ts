/**
 * The shapes of 問手冊 (E12, AI questions about the handbook) shared by the server function
 * (api/_rag/), the page (pages/AskPage.tsx) and the eval script (scripts/rag-eval.ts). Pure types.
 */

/** The answer's language: the interface language (lib/i18n.ts), which the model answers in */
export type AskLang = 'zh-TW' | 'en'
export const ASK_LANGS: readonly AskLang[] = ['zh-TW', 'en']
export const isAskLang = (value: unknown): value is AskLang => ASK_LANGS.includes(value as AskLang)

/** One retrieved section as the model sees it: numbered from 1 in the prompt, so `[2]` cites `n: 2` */
export interface RagSource {
  n: number
  slug: string
  /** Absent for a convention-level record (its name and summary) */
  sectionId?: string
  /** e.g. "測試特約甲（虛構） › 佔位答叫表（測試）" */
  label: string
  /** The deep link the citation opens: /c/:slug/:sectionId, or /c/:slug */
  path: string
}

export type AnswerSegment = { kind: 'text'; text: string } | { kind: 'cite'; n: number }

/**
 * What the model's reply means after `parseAnswer` (lib/rag/answer.ts):
 * - `answered`: text with citations, each `[n]` a source the model was given;
 * - `not_found`: the handbook (the retrieved sections) does not answer it. `reason` says how we
 *   know: the model said so, nothing was retrieved, or the reply cited nothing it was given (an
 *   uncited answer is never shown: every claim must point at the handbook).
 */
export type ParsedAnswer =
  | {
      kind: 'answered'
      segments: AnswerSegment[]
      /** The sources cited, in order of first citation */
      cited: number[]
      /** `[n]` markers that point at no source given (dropped from `segments`) */
      invalid: number[]
      /** Sentences or bullet lines that carry no citation (the eval counts them; 0 is the goal) */
      uncited: number
    }
  | { kind: 'not_found'; reason: 'model' | 'no_sources' | 'uncited' | 'declined' }

export interface RagQuota {
  /** Questions per member per day (Taiwan time) */
  limit: number
  used: number
  remaining: number
}

export interface RagUsage {
  inputTokens: number
  outputTokens: number
  cacheReadTokens: number
  cacheWriteTokens: number
}

/** POST /api/rag */
export interface RagAnswerResponse {
  answer: ParsedAnswer
  /** Every section sent to the model (or that would have been), numbered as the citations count */
  sources: RagSource[]
  /** Served from the answer cache: it cost nothing and did not use the member's quota */
  cached: boolean
  /**
   * Asked by this member earlier today (e.g. in the other language, before switching the
   * interface): a new answer, but it did not use the quota again
   */
  repeat: boolean
  model: string
  /** Zero when no model call was made (cached, or nothing retrieved) */
  usage: RagUsage
  costUsd: number
  quota: RagQuota
}

/** GET /api/rag: whether the page can ask, and how many questions are left today */
export interface RagStatus {
  configured: boolean
  model: string
  quota: RagQuota
  /** The day's global budget is spent: nobody can ask until tomorrow */
  budgetSpent: boolean
  maxQuestionLength: number
}

/** The codes of the endpoint's errors (`{ error, code }`, like the Worker's); the page words them */
export type RagErrorCode =
  | 'unauthenticated'
  | 'forbidden_origin'
  | 'not_configured'
  | 'bad_request'
  | 'question_empty'
  | 'question_too_long'
  | 'quota_exceeded'
  | 'budget_spent'
  | 'handbook_unavailable'
  | 'upstream_error'
  | 'method_not_allowed'
