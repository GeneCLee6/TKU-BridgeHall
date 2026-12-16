import { toAsciiSuits } from '../calls.ts'
import type { SearchRecord } from '../search.ts'

/**
 * Retrieval for 問手冊 (E12): BM25 over the search index's records, one per section (the same
 * records the search box uses, GET /api/book/search-index; lib/search.ts `buildRecords`).
 *
 * Why not the search box's Fuse? Fuse scores how closely the whole query matches a field, which
 * suits "2D" or "斯台曼" but not a question like 「1NT 開叫後同伴叫 2♣ 是什麼意思？」: nothing
 * matches the whole sentence. BM25 instead adds up the evidence of each term, rarer terms weigh
 * more, and a long section does not win only by being long. No vector database in M1: the handbook
 * is small (about 22 conventions) and its words are precise (bids, point ranges, names), which is
 * where keyword retrieval is strong; the eval (scripts/rag-eval.ts) measures recall@6.
 *
 * Tokens: Chinese has no spaces, so each run of Chinese characters becomes overlapping character
 * pairs (「答叫原則」→ 答叫 叫原 原則), the usual way to index Chinese without a dictionary; ASCII
 * words and bids stay whole (「1NT」「2c」「15」). Suits are normalised first, so 2♣, 2C and
 * 「2梅花」 are the same token.
 */

/** BM25's usual constants: k1 caps how much repeating a term helps, b how much length is normalised */
const K1 = 1.2
const B = 0.75

/**
 * Field weights, as the search box weighs them (lib/search.ts `searchRecords`): a term in a section
 * title counts three times, in tags twice, in the bids 1.5 (rounded up to 2), in the text once. The
 * label (the convention and parent section titles) counts once, so 「雷本索 遭插叫」 finds the
 * sections under that convention's 遭插叫. Weighting by repetition keeps it plain BM25.
 */
const FIELD_WEIGHTS: [keyof SearchRecord, number][] = [
  ['name', 3],
  ['tags', 2],
  ['bids', 2],
  ['label', 1],
  ['text', 1],
]

/** The old handbook (category system) gives way to an equally good match in a convention, as in search */
const LEGACY_FACTOR = 0.8

/**
 * Words that only shape a question (「什麼」「怎麼」「請問」), as character pairs: they would add the
 * same small score to everything. Kept short on purpose: BM25's IDF already discounts common pairs.
 */
const STOP = new Set(['什麼', '麼是', '是什', '怎麼', '麼叫', '如何', '請問', '問一', '一下', '可以', '意思', '代表', '甚麼', '為什', '的意', '是否'])

const SUIT_WORD: Record<string, string> = { 黑桃: 'S', 紅心: 'H', 方塊: 'D', 梅花: 'C', 無王: 'NT', 無將: 'NT' }

/** Full-width to half-width, suits to letters, 「2黑桃」 to 2S, lower case */
export function normaliseText(text: string): string {
  return toAsciiSuits(text.normalize('NFKC'))
    .replace(/([1-7])\s*(黑桃|紅心|方塊|梅花|無王|無將)/g, (_, level: string, suit: string) => `${level}${SUIT_WORD[suit]}`)
    .toLowerCase()
}

const HAN = /\p{Script=Han}/u

/** The terms of a text: ASCII words whole, Chinese as overlapping character pairs (a lone character stays one) */
export function tokenize(text: string): string[] {
  const tokens: string[] = []
  const flushHan = (run: string) => {
    if (run.length === 1) tokens.push(run)
    for (let i = 0; i + 1 < run.length; i++) {
      const pair = run.slice(i, i + 2)
      if (!STOP.has(pair)) tokens.push(pair)
    }
  }
  let han = ''
  let word = ''
  for (const ch of normaliseText(text)) {
    if (HAN.test(ch)) {
      if (word) tokens.push(word)
      word = ''
      han += ch
    } else if (/[a-z0-9]/.test(ch)) {
      if (han) flushHan(han)
      han = ''
      word += ch
    } else {
      if (han) flushHan(han)
      if (word) tokens.push(word)
      han = ''
      word = ''
    }
  }
  if (han) flushHan(han)
  if (word) tokens.push(word)
  return tokens
}

export interface RetrievalHit {
  record: SearchRecord
  score: number
}

export interface Bm25Index {
  records: SearchRecord[]
  /** Term frequencies per record (weighted by field) */
  docs: Map<string, number>[]
  lengths: number[]
  averageLength: number
  /** How many records contain each term */
  df: Map<string, number>
}

/** Index the records once; `retrieve` then scores a question against them */
export function buildBm25Index(records: SearchRecord[]): Bm25Index {
  const df = new Map<string, number>()
  const docs: Map<string, number>[] = []
  const lengths: number[] = []
  for (const record of records) {
    const tf = new Map<string, number>()
    let length = 0
    for (const [field, weight] of FIELD_WEIGHTS) {
      const value = record[field]
      if (typeof value !== 'string' || !value) continue
      for (const token of tokenize(value)) {
        tf.set(token, (tf.get(token) ?? 0) + weight)
        length += weight
      }
    }
    for (const token of tf.keys()) df.set(token, (df.get(token) ?? 0) + 1)
    docs.push(tf)
    lengths.push(length)
  }
  const total = lengths.reduce((a, b) => a + b, 0)
  return { records, docs, lengths, averageLength: records.length ? total / records.length : 0, df }
}

/** The id a citation and the eval use for a record: `slug/sectionId`, or `slug` for a convention's own record */
export const recordId = (record: Pick<SearchRecord, 'slug' | 'sectionId'>) =>
  record.sectionId ? `${record.slug}/${record.sectionId}` : record.slug

/** How much a section of the convention the reader has open counts for, over the rest (`prefer`) */
export const PREFER_FACTOR = 1.5

/**
 * The `k` best records for a question, best first; empty when no term of the question occurs in the
 * handbook at all (then nothing is sent to the model: the answer is 「手冊裡找不到」 at no cost).
 * Records that are not conventions (articles, glossary terms: their slugs have a `/`) are skipped;
 * the index from the Worker has none, and M1 answers from the conventions only.
 *
 * `prefer` is the convention the reader has open (the Ask panel's page context): its sections that
 * match at all count `PREFER_FACTOR` times as much, so a question asked on a convention leans on it,
 * yet a clearly better match elsewhere still makes the list.
 */
export function retrieve(index: Bm25Index, question: string, k = 6, prefer?: string): RetrievalHit[] {
  const terms = [...new Set(tokenize(question))]
  if (!terms.length || !index.records.length) return []
  const n = index.records.length
  const hits: RetrievalHit[] = []
  index.records.forEach((record, i) => {
    if (record.slug.includes('/')) return
    const tf = index.docs[i]
    let score = 0
    for (const term of terms) {
      const f = tf.get(term)
      if (!f) continue
      const df = index.df.get(term) ?? 0
      // BM25's IDF, kept positive for terms in more than half the records
      const idf = Math.log(1 + (n - df + 0.5) / (df + 0.5))
      score += (idf * f * (K1 + 1)) / (f + K1 * (1 - B + (B * index.lengths[i]) / (index.averageLength || 1)))
    }
    if (score <= 0) return
    if (record.legacy) score *= LEGACY_FACTOR
    if (prefer && record.slug === prefer) score *= PREFER_FACTOR
    hits.push({ record, score })
  })
  return hits.sort((a, b) => b.score - a.score).slice(0, k)
}
