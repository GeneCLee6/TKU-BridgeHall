import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { isEvalFile, mean, recallAt, reciprocalRank } from '../../src/lib/rag/eval.ts'
import { buildBm25Index, normaliseText, recordId, retrieve, tokenize } from '../../src/lib/rag/retrieve.ts'
import { buildRecords } from '../../src/lib/search.ts'
import { conventions } from '../fixtures/content.ts'

// The same records the Worker's search index holds for these (made-up) conventions
const index = buildBm25Index(buildRecords(conventions))
const ids = (question: string, k = 6) => retrieve(index, question, k).map((h) => recordId(h.record))

describe('tokenize', () => {
  it('splits Chinese into overlapping character pairs and keeps bids whole', () => {
    expect(tokenize('答叫原則 1NT')).toEqual(['答叫', '叫原', '原則', '1nt'])
  })

  it('treats suit symbols, letters and Chinese suit names as the same bid', () => {
    expect(tokenize('2♣')).toEqual(['2c'])
    expect(tokenize('2C')).toEqual(['2c'])
    expect(tokenize('2梅花')).toEqual(['2c'])
    expect(normaliseText('１ＮＴ　開叫')).toBe('1nt 開叫')
  })

  it('drops the pairs that only shape a question', () => {
    expect(tokenize('請問什麼轉換')).toEqual(['問什', '麼轉', '轉換'])
    expect(tokenize('什麼')).toEqual([])
  })
})

describe('retrieve', () => {
  it('ranks the sections with the bid at the top', () => {
    expect(ids('1NT 開叫後答叫 2♣ 是什麼意思？', 2).sort()).toEqual(['fixture-alpha/after-2c', 'fixture-alpha/responses'])
  })

  it('finds a section by words of its parent (the label)', () => {
    expect(ids('2♣ 之後開叫者叫 2♥')).toContain('fixture-alpha/after-2c')
  })

  it('returns nothing when no word of the question is in the handbook (no model call, no cost)', () => {
    expect(retrieve(index, 'zzz qqq')).toEqual([])
    expect(retrieve(index, '   ')).toEqual([])
  })

  it('returns at most k hits, best first', () => {
    const hits = retrieve(index, '測試', 3)
    expect(hits).toHaveLength(3)
    expect(hits[0].score).toBeGreaterThanOrEqual(hits[1].score)
  })
})

describe('the draft eval questions (tests/fixtures/rag-eval.json)', () => {
  const file: unknown = JSON.parse(readFileSync('tests/fixtures/rag-eval.json', 'utf8'))

  it('is an eval file of 20 drafts, none verified yet', () => {
    expect(isEvalFile(file)).toBe(true)
    if (!isEvalFile(file)) return
    expect(file.questions).toHaveLength(20)
    expect(file.questions.every((q) => q.draft === true && q.verified === false)).toBe(true)
  })

  it('only names sections that exist', () => {
    if (!isEvalFile(file)) return
    const known = new Set(buildRecords(conventions).map(recordId))
    for (const q of file.questions) for (const id of q.expected) expect(known, `${q.id}: ${id}`).toContain(id)
  })

  // A regression gate on retrieval: if a change to tokenising or weighting loses a section, this fails
  it('retrieval finds every expected section in the top 6, and most of them first', () => {
    if (!isEvalFile(file)) return
    const answerable = file.questions.filter((q) => !q.expectNotFound)
    expect(mean(answerable.map((q) => recallAt(q.expected, ids(q.question))))).toBe(1)
    expect(mean(answerable.map((q) => reciprocalRank(q.expected, ids(q.question))))).toBeGreaterThanOrEqual(0.75)
  })
})

describe('eval arithmetic', () => {
  it('recall, reciprocal rank and mean', () => {
    expect(recallAt(['a', 'b'], ['b', 'c'])).toBe(0.5)
    expect(recallAt([], ['a'])).toBeNull()
    expect(reciprocalRank(['b'], ['a', 'b'])).toBe(0.5)
    expect(reciprocalRank(['z'], ['a'])).toBe(0)
    expect(mean([1, null, 0])).toBe(0.5)
    expect(mean([null])).toBeNull()
  })
})
