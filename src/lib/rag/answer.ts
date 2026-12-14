import { NOT_FOUND } from './prompt.ts'
import type { AnswerSegment, ParsedAnswer } from './types.ts'

/**
 * Reads the model's reply (問手冊, E12): splits it into text and citations `[n]`, checks each
 * citation against the sources the model was actually given, and decides whether it is an answer.
 *
 * The server enforces the grounding rule here rather than trusting the model: a reply that cites
 * none of its sources is treated as 「手冊裡找不到」, never shown as an answer. Citations to a
 * source number that was not given are dropped and counted (`invalid`), and sentences without any
 * citation are counted (`uncited`) so the eval can measure how often the model breaks the rule.
 */

const MARKER = /\[(\d{1,2})\]/g

/** `。[1]` → `[1]。`: a citation written after the full stop belongs to the sentence before it */
const pullMarkersIn = (text: string) => text.replace(/([。！？.!?])(\s*)((?:\[\d{1,2}\])+)/g, '$3$1$2')

/** Sentences and bullet lines that say something (not just punctuation or a lone marker) */
function claims(text: string): string[] {
  return pullMarkersIn(text)
    .split(/(?<=[。！？!?])|(?<=\.)\s|\n/)
    .map((s) => s.trim())
    .filter((s) => s.replace(MARKER, '').replace(/[\s\p{P}-]/gu, '').length >= 2)
}

export function parseAnswer(reply: string, sourceNumbers: readonly number[]): ParsedAnswer {
  const text = reply.trim()
  if (!text || text === NOT_FOUND || text.startsWith(NOT_FOUND)) return { kind: 'not_found', reason: 'model' }
  const valid = new Set(sourceNumbers)
  const segments: AnswerSegment[] = []
  const cited: number[] = []
  const invalid: number[] = []
  let last = 0
  for (const match of text.matchAll(MARKER)) {
    const n = Number(match[1])
    const before = text.slice(last, match.index)
    if (before) segments.push({ kind: 'text', text: before })
    last = (match.index ?? 0) + match[0].length
    if (!valid.has(n)) {
      if (!invalid.includes(n)) invalid.push(n)
      continue
    }
    // [1][1] or a repeat right after the same citation shows one chip
    const previous = segments.at(-1)
    if (previous?.kind === 'cite' && previous.n === n) continue
    segments.push({ kind: 'cite', n })
    if (!cited.includes(n)) cited.push(n)
  }
  const rest = text.slice(last)
  if (rest) segments.push({ kind: 'text', text: rest })
  if (!cited.length) return { kind: 'not_found', reason: 'uncited' }
  const citesValid = (claim: string) => [...claim.matchAll(MARKER)].some((m) => valid.has(Number(m[1])))
  const uncited = claims(text).filter((claim) => !citesValid(claim)).length
  return { kind: 'answered', segments, cited, invalid, uncited }
}

/** The answer as plain text, citations as [n] (the eval report, copying) */
export const answerText = (answer: ParsedAnswer) =>
  answer.kind === 'answered' ? answer.segments.map((s) => (s.kind === 'text' ? s.text : `[${s.n}]`)).join('') : NOT_FOUND
