// The eval of 問手冊 (E12): how well retrieval finds the right sections, how often the answer
// cites the right ones, whether it says 「找不到」 exactly when it should, and what each question
// costs — for the RAG pipeline the site serves, or a full-context baseline that sends the model
// every section, so accuracy can be weighed against cost (docs/PRD/e12-handbook-qa.md).
//
//   npm run rag-eval -- --retrieval-only                 retrieval only: no model, no key, no cost
//   npm run rag-eval                                     RAG over the made-up test conventions
//   npm run rag-eval -- --mode both                      RAG and the full-context baseline
//   npm run rag-eval -- --content private --file src/content-private/rag-eval.json
//                                                        the club's conventions and its own eval file
//
// Options: --file <eval.json> (default tests/fixtures/rag-eval.json), --content fixtures|private,
// --mode rag|full|both, --k <n> (default 6), --limit <n> questions, --model <id> (default RAG_MODEL
// or claude-haiku-5-5), --max-tokens <n>. Needs ANTHROPIC_API_KEY unless --retrieval-only. Prints a
// table and writes the full report (answers included) to tmp/rag-eval/ (gitignored); the club's
// answers stay on this machine. Every question asked costs money: the summary says how much.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { askClaude, createClient, DEFAULT_MODEL } from '../api/_rag/claude.ts'
import { answerText, parseAnswer } from '../src/lib/rag/answer.ts'
import { costUsd, NO_USAGE } from '../src/lib/rag/cost.ts'
import { citationAccuracy, isEvalFile, mean, recallAt, reciprocalRank, refusalCorrect, type EvalQuestion } from '../src/lib/rag/eval.ts'
import { allPassages } from '../src/lib/rag/passages.ts'
import { buildBm25Index, recordId, retrieve } from '../src/lib/rag/retrieve.ts'
import { sourceId, sourcesFromRecords } from '../src/lib/rag/sources.ts'
import type { ParsedAnswer, RagSource, RagUsage } from '../src/lib/rag/types.ts'
import { buildRecords } from '../src/lib/search.ts'
import type { Convention } from '../src/types/convention.ts'
import { privateConventionsOrExit } from './content-source.ts'

const { values: args } = parseArgs({
  options: {
    file: { type: 'string', default: 'tests/fixtures/rag-eval.json' },
    content: { type: 'string', default: 'fixtures' },
    mode: { type: 'string', default: 'rag' },
    k: { type: 'string', default: '6' },
    limit: { type: 'string' },
    model: { type: 'string' },
    'max-tokens': { type: 'string', default: '1024' },
    'retrieval-only': { type: 'boolean', default: false },
  },
})

const mode = args.mode as 'rag' | 'full' | 'both'
if (!['rag', 'full', 'both'].includes(mode)) throw new Error('--mode is rag, full or both')
const k = Number(args.k)
const model = args.model ?? process.env.RAG_MODEL ?? DEFAULT_MODEL
const maxTokens = Number(args['max-tokens'])
const retrievalOnly = args['retrieval-only']

const raw: unknown = JSON.parse(readFileSync(args.file, 'utf8'))
if (!isEvalFile(raw)) throw new Error(`${args.file} is not an eval file (version 1, questions with id, question, expected, expectNotFound)`)
const questions = raw.questions.slice(0, args.limit ? Number(args.limit) : undefined)

const conventions: Convention[] =
  args.content === 'private'
    ? await privateConventionsOrExit()
    : ((await import('../tests/fixtures/content.ts')) as { conventions: Convention[] }).conventions
const bySlug = new Map(conventions.map((c) => [c.slug, c]))
// The same records the Worker's search index holds (scripts/search-index.ts builds it this way)
const index = buildBm25Index(buildRecords(conventions))

const apiKey = process.env.ANTHROPIC_API_KEY?.trim()
if (!retrievalOnly && !apiKey) {
  console.error('ANTHROPIC_API_KEY is not set. Set it to ask the model, or run with --retrieval-only (no model, no cost).')
  process.exit(2)
}
const client = apiKey ? createClient(apiKey) : undefined

interface Row {
  id: string
  mode: 'rag' | 'full'
  question: string
  draft: boolean
  retrieved: string[]
  recall: number | null
  reciprocalRank: number | null
  answer?: ParsedAnswer
  text?: string
  cited: string[]
  citationAccuracy: number | null
  refusalCorrect?: boolean
  usage: RagUsage
  costUsd: number
  ms: number
}

const full = allPassages(conventions)
const fullSources: RagSource[] = full.map((p, i) => ({
  n: i + 1,
  slug: p.slug,
  ...(p.sectionId && { sectionId: p.sectionId }),
  label: p.label,
  path: '',
}))

async function run(q: EvalQuestion, runMode: 'rag' | 'full'): Promise<Row> {
  const hits = retrieve(index, q.question, k)
  const retrieved = hits.map((h) => recordId(h.record))
  const base: Row = {
    id: q.id,
    mode: runMode,
    question: q.question,
    draft: q.draft !== false || q.verified !== true,
    retrieved,
    recall: recallAt(q.expected, retrieved),
    reciprocalRank: reciprocalRank(q.expected, retrieved),
    cited: [],
    citationAccuracy: null,
    usage: NO_USAGE,
    costUsd: 0,
    ms: 0,
  }
  if (retrievalOnly || !client) return base
  const { sources, passages } =
    runMode === 'rag'
      ? sourcesFromRecords(
          hits.map((h) => h.record),
          (slug) => bySlug.get(slug),
        )
      : { sources: fullSources, passages: full.map((p) => p.text) }
  let answer: ParsedAnswer = { kind: 'not_found', reason: 'no_sources' }
  let usage = NO_USAGE
  const started = Date.now()
  if (sources.length) {
    const result = await askClaude(client, {
      model,
      maxTokens,
      question: q.question,
      lang: q.lang ?? 'zh-TW',
      sources: sources.map((s, i) => ({ n: s.n, label: s.label, text: passages[i] })),
      // The baseline sends the same sources every time: cached after the first question
      cacheSources: runMode === 'full',
    })
    usage = result.usage
    answer =
      result.stopReason === 'refusal' ? { kind: 'not_found', reason: 'declined' } : parseAnswer(result.reply, sources.map((s) => s.n))
  }
  const cited = answer.kind === 'answered' ? answer.cited.map((n) => sourceId(sources[n - 1])) : []
  return {
    ...base,
    answer,
    text: answerText(answer),
    cited,
    citationAccuracy: citationAccuracy(q.expected, cited),
    refusalCorrect: refusalCorrect(q.expectNotFound, answer),
    usage,
    costUsd: costUsd(model, usage),
    ms: Date.now() - started,
  }
}

const modes: ('rag' | 'full')[] = retrievalOnly ? ['rag'] : mode === 'both' ? ['rag', 'full'] : [mode]
const rows: Row[] = []
for (const runMode of modes)
  for (const q of questions) {
    const row = await run(q, runMode)
    rows.push(row)
    const pct = (v: number | null | undefined) => (v === null || v === undefined ? '  — ' : `${Math.round(v * 100)}%`.padStart(4))
    const outcome = row.answer ? (row.answer.kind === 'answered' ? `answered(${row.answer.uncited} uncited)` : `not_found:${row.answer.reason}`) : 'retrieval only'
    console.log(
      [
        row.id.padEnd(5),
        runMode.padEnd(4),
        `recall@${k} ${pct(row.recall)}`,
        `rr ${row.reciprocalRank === null ? ' — ' : row.reciprocalRank.toFixed(2)}`,
        `cite ${pct(row.citationAccuracy)}`,
        row.refusalCorrect === undefined ? '' : row.refusalCorrect ? 'refusal ok ' : 'REFUSAL X  ',
        outcome.padEnd(22),
        `${row.usage.inputTokens + row.usage.cacheReadTokens + row.usage.cacheWriteTokens} in / ${row.usage.outputTokens} out`,
        `$${row.costUsd.toFixed(5)}`,
      ].join('  '),
    )
  }

const summary = modes.map((runMode) => {
  const mine = rows.filter((r) => r.mode === runMode)
  const asked = mine.filter((r) => r.refusalCorrect !== undefined)
  const total = mine.reduce((a, r) => a + r.costUsd, 0)
  return {
    mode: runMode,
    questions: mine.length,
    recallAtK: mean(mine.map((r) => r.recall)),
    mrr: mean(mine.map((r) => r.reciprocalRank)),
    citationAccuracy: mean(mine.map((r) => r.citationAccuracy)),
    refusalAccuracy: asked.length ? asked.filter((r) => r.refusalCorrect).length / asked.length : null,
    uncitedClaims: mine.reduce((a, r) => a + (r.answer?.kind === 'answered' ? r.answer.uncited : 0), 0),
    inputTokens: mine.reduce((a, r) => a + r.usage.inputTokens + r.usage.cacheReadTokens + r.usage.cacheWriteTokens, 0),
    outputTokens: mine.reduce((a, r) => a + r.usage.outputTokens, 0),
    costUsd: total,
    costPerQuestionUsd: asked.length ? total / asked.length : 0,
  }
})
console.log('')
for (const s of summary)
  console.log(
    `${s.mode}: ${s.questions} questions · recall@${k} ${s.recallAtK?.toFixed(3) ?? '—'} · MRR ${s.mrr?.toFixed(3) ?? '—'} · citation accuracy ${s.citationAccuracy?.toFixed(3) ?? '—'} · refusal ${s.refusalAccuracy?.toFixed(3) ?? '—'} · uncited claims ${s.uncitedClaims} · ${s.inputTokens} in / ${s.outputTokens} out tokens · US$${s.costUsd.toFixed(4)} (US$${s.costPerQuestionUsd.toFixed(5)} a question)`,
  )
const drafts = rows.filter((r) => r.draft).length
if (drafts) console.log(`\nNote: ${drafts} of ${rows.length} rows come from DRAFT questions not yet verified by the owner.`)

const dir = join('tmp', 'rag-eval')
mkdirSync(dir, { recursive: true })
const out = join(dir, `report-${new Date().toISOString().replace(/[:.]/g, '-')}.json`)
writeFileSync(out, JSON.stringify({ file: args.file, content: args.content, model, k, summary, rows }, null, 2))
console.log(`Report: ${out}`)
