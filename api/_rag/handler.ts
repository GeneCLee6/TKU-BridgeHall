import { createHash } from 'node:crypto'
import type Anthropic from '@anthropic-ai/sdk'
import { parseAnswer } from '../../src/lib/rag/answer.ts'
import { costUsd, MAX_QUESTION_CHARS, NO_USAGE, normaliseQuestion } from '../../src/lib/rag/cost.ts'
import { PROMPT_VERSION } from '../../src/lib/rag/prompt.ts'
import { retrieve } from '../../src/lib/rag/retrieve.ts'
import { isAskLang, type ParsedAnswer, type RagAnswerResponse, type RagErrorCode, type RagQuota, type RagSource, type RagStatus } from '../../src/lib/rag/types.ts'
import { sourcesFromRecords } from '../../src/lib/rag/sources.ts'
import { askClaude, createClient } from './claude.ts'
import { readConfig, type RagConfig } from './config.ts'
import { loadCorpus } from './corpus.ts'
import type { RagStore } from './store.ts'
import { tableClient } from './table.ts'

/**
 * 問手冊's endpoint (E12), `/api/rag`, as a plain function of the request (no Node `req`/`res`;
 * api/_rag/node.ts adapts it), so the tests drive it with a fake Worker, a memory store and a mocked
 * Claude client.
 *
 *   GET  → RagStatus: is it configured, how many questions are left today
 *   POST { question, lang, context? } → RagAnswerResponse (`context`: the convention open on the page)
 *
 * A question goes through, in order (each step can stop it, and the cheap ones come first):
 *   origin → signed-in member (the Worker says) → configured → valid question →
 *   answer cache (free) → retrieval (nothing found: free 「找不到」) →
 *   member's daily quota (not again for a question already asked today, e.g. in the other
 *   language after switching the interface) → site's daily budget → Claude (fixed prompt, max_tokens) →
 *   citations checked → spend recorded → answer cached.
 */

/** How many sections go to the model */
export const TOP_K = 6

/** The Worker's club when a request names none (as the Worker does) */
const DEFAULT_CLUB = 'tku'

/** A convention's slug, as the page sends it for context */
const SLUG = /^[a-z0-9][a-z0-9-]{0,79}$/

/** Counters live two days: long enough to outlast the day they count */
const COUNTER_TTL = 2 * 86_400

export interface RagRequest {
  method: string
  headers: Record<string, string | string[] | undefined>
  body: unknown
}

export interface RagResult {
  status: number
  body: unknown
}

export interface RagDeps {
  env: Record<string, string | undefined>
  store: RagStore
  fetch?: typeof fetch
  /** Injected so tests never reach the network */
  client?: (apiKey: string) => Anthropic
  now?: () => number
}

/** The error's text is Traditional Chinese, like the Worker's; the page shows its own words by `code` */
const MESSAGES: Record<RagErrorCode, string> = {
  unauthenticated: '請先登入。',
  forbidden_origin: '這個服務只給淡江橋館的網頁使用。',
  not_configured: '問手冊還沒有設定好（伺服器缺少 ANTHROPIC_API_KEY）。',
  bad_request: '請求的格式不對。',
  question_empty: '請先輸入問題。',
  question_too_long: `問題太長了，請在 ${MAX_QUESTION_CHARS} 字以內。`,
  quota_exceeded: '你今天的提問次數用完了，明天再來。',
  budget_spent: '今天全站的問答額度用完了，明天再來。',
  handbook_unavailable: '暫時讀不到手冊內容，請稍後再試。',
  upstream_error: '問答服務暫時無法回答，請稍後再試。',
  method_not_allowed: '只接受 GET 與 POST。',
}

const fail = (status: number, code: RagErrorCode, extra: object = {}): RagResult => ({
  status,
  body: { error: MESSAGES[code], code, ...extra },
})

const header = (headers: RagRequest['headers'], name: string) => {
  const value = headers[name]
  return Array.isArray(value) ? value[0] : value
}

/**
 * Cheapest layer against someone scripting the endpoint from another site: a browser always sends
 * Origin on a cross-site POST. A missing Origin is let through (same-origin requests may omit it);
 * the session cookie is what actually decides who may ask.
 */
function originAllowed(headers: RagRequest['headers'], config: RagConfig): boolean {
  const origin = header(headers, 'origin')
  if (!origin) return true
  try {
    const host = new URL(origin).host
    return host === header(headers, 'x-forwarded-host') || host === header(headers, 'host') || config.allowedOrigins.includes(origin)
  } catch {
    return false
  }
}

/** The club's day: quotas and the budget reset at midnight in Taiwan (UTC+8) */
export const taiwanDay = (now: number) => new Date(now + 8 * 3_600_000).toISOString().slice(0, 10)

const sha = (text: string) => createHash('sha256').update(text).digest('hex').slice(0, 32)

interface CachedAnswer {
  answer: ParsedAnswer
  sources: RagSource[]
  model: string
}

export async function handleRag(request: RagRequest, deps: RagDeps): Promise<RagResult> {
  const config = readConfig(deps.env)
  const now = (deps.now ?? Date.now)()
  const { store } = deps
  if (request.method !== 'GET' && request.method !== 'POST') return fail(405, 'method_not_allowed')
  if (!originAllowed(request.headers, config)) return fail(403, 'forbidden_origin')

  // Who is asking: the Worker decides, from the session cookie the browser sent us
  const table = tableClient(config.tableUrl, request.headers, deps.fetch)
  let member
  try {
    member = await table.me()
  } catch {
    return fail(502, 'handbook_unavailable')
  }
  if (!member) return fail(401, 'unauthenticated')
  const club = member.clubId || header(request.headers, 'x-club-id') || DEFAULT_CLUB

  const day = taiwanDay(now)
  const quotaKey = `rag:q:${day}:${club}:${member.id}`
  const spendKey = `rag:spend:${day}`
  const quota = async (used?: number): Promise<RagQuota> => {
    const n = used ?? Number((await store.get(quotaKey)) ?? 0)
    return { limit: config.userDailyLimit, used: n, remaining: Math.max(0, config.userDailyLimit - n) }
  }
  const budgetSpent = async () => Number((await store.get(spendKey)) ?? 0) >= config.dailyBudgetUsd * 1_000_000

  if (request.method === 'GET') {
    const status: RagStatus = {
      configured: Boolean(config.apiKey),
      model: config.model,
      quota: await quota(),
      budgetSpent: await budgetSpent(),
      maxQuestionLength: MAX_QUESTION_CHARS,
    }
    return { status: 200, body: status }
  }

  if (!config.apiKey) return fail(503, 'not_configured')

  const body = request.body as { question?: unknown; lang?: unknown; context?: unknown } | null
  if (!body || typeof body !== 'object' || typeof body.question !== 'string') return fail(400, 'bad_request')
  const question = body.question.trim()
  if (!question) return fail(400, 'question_empty')
  if (question.length > MAX_QUESTION_CHARS) return fail(400, 'question_too_long')
  const lang = isAskLang(body.lang) ? body.lang : 'zh-TW'
  const asked = typeof body.context === 'string' && SLUG.test(body.context) ? body.context : undefined

  let corpus
  try {
    corpus = await loadCorpus(table, club, now)
  } catch {
    return fail(502, 'handbook_unavailable')
  }

  // The page's convention counts only when the handbook has it
  const context = asked && corpus.index.records.some((r) => r.slug === asked) ? asked : undefined

  const respond = async (cachedAnswer: CachedAnswer, extra: Partial<RagAnswerResponse> = {}): Promise<RagResult> => {
    const response: RagAnswerResponse = {
      ...cachedAnswer,
      cached: false,
      repeat: false,
      usage: NO_USAGE,
      costUsd: 0,
      quota: await quota(),
      ...extra,
    }
    return { status: 200, body: response }
  }

  // The same question about the same content in the same language costs nothing the second time
  const normalised = normaliseQuestion(question)
  const cacheKey = `rag:a:${sha([PROMPT_VERSION, config.model, lang, corpus.version, club, context ?? '', normalised].join('|'))}`
  // Asked today by this member: the other language's answer will not use the quota again
  const askedKey = `rag:asked:${day}:${club}:${member.id}:${sha(normalised)}`
  const hit = await store.get(cacheKey)
  if (hit) {
    const cachedAnswer = JSON.parse(hit) as CachedAnswer
    if (cachedAnswer.answer.kind === 'answered') await store.set(askedKey, '1', COUNTER_TTL)
    return respond(cachedAnswer, { cached: true })
  }
  const remember = async (answer: CachedAnswer) => {
    if (config.cacheTtlSeconds > 0) await store.set(cacheKey, JSON.stringify(answer), config.cacheTtlSeconds)
  }

  // Nothing in the handbook shares a word with the question: 「找不到」, without asking the model
  const hits = retrieve(corpus.index, question, TOP_K, context)
  const nothing: CachedAnswer = { answer: { kind: 'not_found', reason: 'no_sources' }, sources: [], model: config.model }
  if (!hits.length) {
    await remember(nothing)
    return respond(nothing)
  }

  // Only now does the question cost money: count it against the member's quota and the site's
  // budget. A question this member already asked today (in either language, on any page) does
  // not count again: switching the interface to the other language re-asks it, and that must not
  // use the quota twice. The site's budget still applies, since it is another model call.
  const repeat = Boolean(await store.get(askedKey))
  const used = repeat ? Number((await store.get(quotaKey)) ?? 0) : await store.incrBy(quotaKey, 1, COUNTER_TTL)
  const refund = async () => {
    if (!repeat) await store.incrBy(quotaKey, -1, COUNTER_TTL)
  }
  if (!repeat && used > config.userDailyLimit) {
    await refund()
    return fail(429, 'quota_exceeded', { quota: await quota() })
  }
  if (await budgetSpent()) {
    await refund()
    return fail(429, 'budget_spent', { quota: await quota() })
  }

  let built: ReturnType<typeof sourcesFromRecords>
  try {
    const slugs = [...new Set(hits.map((h) => h.record.slug))]
    const loaded = new Map(await Promise.all(slugs.map(async (slug) => [slug, await corpus.convention(slug, table)] as const)))
    built = sourcesFromRecords(
      hits.map((h) => h.record),
      (slug) => loaded.get(slug),
    )
  } catch {
    await refund()
    return fail(502, 'handbook_unavailable')
  }
  const { sources, passages } = built
  if (!sources.length) {
    await refund()
    return respond(nothing)
  }

  let result
  try {
    const client = (deps.client ?? createClient)(config.apiKey)
    result = await askClaude(client, {
      model: config.model,
      maxTokens: config.maxTokens,
      question,
      lang,
      sources: sources.map((s, i) => ({ n: s.n, label: s.label, text: passages[i] })),
    })
  } catch (error) {
    await refund()
    // Logged without the request: the status and type are enough to tell a bad key from an outage
    console.error('rag: Claude call failed', (error as { status?: number }).status ?? '', (error as Error).name)
    return fail(502, 'upstream_error')
  }

  const cost = costUsd(config.model, result.usage)
  await store.incrBy(spendKey, Math.ceil(cost * 1_000_000), COUNTER_TTL)
  if (!repeat) await store.set(askedKey, '1', COUNTER_TTL)
  const answer: ParsedAnswer =
    result.stopReason === 'refusal' ? { kind: 'not_found', reason: 'declined' } : parseAnswer(result.reply, sources.map((s) => s.n))
  const outcome: CachedAnswer = { answer, sources, model: config.model }
  await remember(outcome)
  return respond(outcome, { usage: result.usage, costUsd: cost, quota: await quota(used), repeat })
}
