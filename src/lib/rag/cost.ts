import type { RagUsage } from './types.ts'
import { normaliseText } from './retrieve.ts'

/**
 * What a question costs (問手冊, E12), from the token counts the API reports. US$ per million
 * tokens, Anthropic's list prices (2026-11); update them here when they change. The daily budget
 * (api/_rag) and the eval (scripts/rag-eval.ts) both count with this, so they agree.
 */
export interface ModelPrice {
  input: number
  output: number
  /** Prompts longer than `longThreshold` input tokens are billed at the `long` prices (Haiku 5.5) */
  long?: { threshold: number; input: number; output: number }
}

export const PRICES: Record<string, ModelPrice> = {
  'claude-haiku-5-5': { input: 0.1, output: 0.5, long: { threshold: 100_000, input: 0.5, output: 2.5 } },
  'claude-sonnet-5-5': { input: 2, output: 10 },
  'claude-opus-5-5': { input: 4, output: 20 },
}

/** A model missing from the table is counted at the most expensive price, so the budget errs on the safe side */
const UNKNOWN: ModelPrice = { input: 10, output: 50 }

/** Prompt caching: writing costs 1.25 times the input price, reading 0.1 times */
const CACHE_WRITE = 1.25
const CACHE_READ = 0.1

export function costUsd(model: string, usage: RagUsage): number {
  const price = PRICES[model] ?? UNKNOWN
  const prompt = usage.inputTokens + usage.cacheReadTokens + usage.cacheWriteTokens
  const { input, output } = price.long && prompt > price.long.threshold ? price.long : price
  return (
    (usage.inputTokens * input +
      usage.cacheWriteTokens * input * CACHE_WRITE +
      usage.cacheReadTokens * input * CACHE_READ +
      usage.outputTokens * output) /
    1_000_000
  )
}

export const NO_USAGE: RagUsage = { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 }

/** Longest question accepted, in characters: a question, not a document to summarise */
export const MAX_QUESTION_CHARS = 300

/**
 * The answer cache's view of a question: the same question typed with other spacing, case,
 * full-width letters, suit symbols or a trailing 「？」 is the same question (and costs nothing).
 */
export const normaliseQuestion = (question: string) =>
  normaliseText(question)
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[?？!！。.\s]+$/u, '')
