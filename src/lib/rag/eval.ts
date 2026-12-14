import type { ParsedAnswer } from './types.ts'

/**
 * The scoring of 問手冊's eval (E12; scripts/rag-eval.ts runs it). Pure, so the tests check the
 * arithmetic and the drafts' retrieval without a model.
 *
 * - **recall@k**: of the sections that answer the question, how many retrieval put in the top k.
 *   Retrieval caps everything else: the model can only cite what it was given.
 * - **citation accuracy**: of the sections the answer cites, how many are ones that answer it.
 * - **refusal correctness**: 「找不到」 exactly when the handbook does not answer it (both ways:
 *   refusing an answerable question is a failure too).
 */

export interface EvalQuestion {
  id: string
  question: string
  lang?: 'zh-TW' | 'en'
  /** `slug/sectionId` (or `slug`) of every section that answers it; empty when nothing does */
  expected: string[]
  expectNotFound: boolean
  notes?: string
  draft?: boolean
  verified?: boolean
}

export interface EvalFile {
  version: 1
  questions: EvalQuestion[]
}

export function isEvalFile(value: unknown): value is EvalFile {
  const file = value as EvalFile
  return (
    typeof value === 'object' &&
    value !== null &&
    file.version === 1 &&
    Array.isArray(file.questions) &&
    file.questions.every(
      (q) => typeof q.id === 'string' && typeof q.question === 'string' && Array.isArray(q.expected) && typeof q.expectNotFound === 'boolean',
    )
  )
}

/** Null when there is nothing to recall (a question the handbook does not answer) */
export function recallAt(expected: readonly string[], retrieved: readonly string[]): number | null {
  if (!expected.length) return null
  return expected.filter((id) => retrieved.includes(id)).length / expected.length
}

/**
 * Reciprocal rank of the first section that answers it (1 when it is retrieved first, 1/2 second,
 * 0 when not retrieved): with a small handbook recall@6 is easy, the rank says how good the order is.
 * Null when nothing answers the question.
 */
export function reciprocalRank(expected: readonly string[], retrieved: readonly string[]): number | null {
  if (!expected.length) return null
  const rank = retrieved.findIndex((id) => expected.includes(id))
  return rank < 0 ? 0 : 1 / (rank + 1)
}

/** Null when the answer cites nothing (a refusal) or nothing should be cited */
export function citationAccuracy(expected: readonly string[], cited: readonly string[]): number | null {
  if (!cited.length || !expected.length) return null
  return cited.filter((id) => expected.includes(id)).length / cited.length
}

export const refusalCorrect = (expectNotFound: boolean, answer: ParsedAnswer) => (answer.kind === 'not_found') === expectNotFound

/** The mean of the numbers that are not null; null when there are none */
export function mean(values: readonly (number | null)[]): number | null {
  const present = values.filter((v): v is number => v !== null)
  return present.length ? present.reduce((a, b) => a + b, 0) / present.length : null
}
