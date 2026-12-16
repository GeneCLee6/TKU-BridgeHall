import { DEFAULT_MODEL } from './claude.ts'
import { DEFAULT_TABLE_URL } from './table.ts'

/**
 * 問手冊's settings (E12), all from Vercel's environment variables. None has a `VITE_` prefix, so
 * none reaches the browser. Only `ANTHROPIC_API_KEY` is required; without it the endpoint answers
 * `not_configured` and the page says so.
 */
/** Questions per member per day when RAG_USER_DAILY_LIMIT is not set (20 until 2026-12-15) */
export const DEFAULT_USER_DAILY_LIMIT = 10

export interface RagConfig {
  apiKey: string
  /** RAG_MODEL, default claude-haiku-5-5 */
  model: string
  /** RAG_USER_DAILY_LIMIT: questions per member per day (Taiwan time), default 10 */
  userDailyLimit: number
  /** RAG_DAILY_BUDGET_USD: the whole site's spend per day, default US$1 */
  dailyBudgetUsd: number
  /** RAG_MAX_TOKENS: ceiling on one reply, thinking included, default 1024 (hard cap 4096) */
  maxTokens: number
  /** RAG_CACHE_TTL_SECONDS: how long an answer is reused for the same question, default one day */
  cacheTtlSeconds: number
  /** RAG_ALLOWED_ORIGINS: extra origins besides the request's own host, comma-separated */
  allowedOrigins: string[]
  /** TABLE_URL: the Worker with accounts and the handbook */
  tableUrl: string
}

const number = (value: string | undefined, fallback: number, min: number, max: number) => {
  const n = Number(value)
  return value?.trim() && Number.isFinite(n) ? Math.min(Math.max(n, min), max) : fallback
}

export function readConfig(env: Record<string, string | undefined>): RagConfig {
  return {
    apiKey: (env.ANTHROPIC_API_KEY ?? '').trim(),
    model: env.RAG_MODEL?.trim() || DEFAULT_MODEL,
    userDailyLimit: Math.floor(number(env.RAG_USER_DAILY_LIMIT, DEFAULT_USER_DAILY_LIMIT, 0, 1000)),
    dailyBudgetUsd: number(env.RAG_DAILY_BUDGET_USD, 1, 0, 1000),
    maxTokens: Math.floor(number(env.RAG_MAX_TOKENS, 1024, 128, 4096)),
    cacheTtlSeconds: Math.floor(number(env.RAG_CACHE_TTL_SECONDS, 86_400, 0, 30 * 86_400)),
    allowedOrigins: (env.RAG_ALLOWED_ORIGINS ?? '').split(',').map((o) => o.trim()).filter(Boolean),
    tableUrl: env.TABLE_URL?.trim() || DEFAULT_TABLE_URL,
  }
}
