/**
 * A short-lived cache of the Worker's GET answers (2026-12-15), so moving between pages does not
 * fetch the same lists again: before it, every visit to 討論區, 隊伍, 學習 or 練習 waited for two to six
 * calls to the Worker (about 250 ms each from Taiwan or Australia), even when they had just been
 * fetched by the page before (members, boards, paths are read by several pages).
 *
 * - Only the paths in `RULES` are kept, each for its own time. Within `fresh` the answer is reused
 *   as it is; after that, until `stale`, it is still given at once but fetched again in the
 *   background for next time (stale-while-revalidate). Lists other members change often (the
 *   forum's feed) have a short `fresh` and no `stale`.
 * - Calls made at the same time share one request.
 * - Any other method (POST, PUT, PATCH, DELETE) empties the cache, so the member always sees their
 *   own changes; so does a change of club or account.
 *
 * Pure: lib/api.ts `request` calls `cachedGet`. Tests clear it between cases (tests/setup.ts).
 */
interface Rule {
  match: RegExp
  /** ms the answer is used as it is */
  fresh: number
  /** ms it is still shown while a fresh one is fetched in the background (0: never) */
  stale: number
}

const S = 1000
const M = 60 * S

export const RULES: readonly Rule[] = [
  // Read by several pages, rarely changed
  { match: /^\/api\/club\/members$/, fresh: 2 * M, stale: 30 * M },
  { match: /^\/api\/forum\/boards$/, fresh: 2 * M, stale: 30 * M },
  { match: /^\/api\/forum\/tags$/, fresh: M, stale: 10 * M },
  { match: /^\/api\/book\/paths$/, fresh: M, stale: 10 * M },
  { match: /^\/api\/book\/paths\/progress$/, fresh: 30 * S, stale: 10 * M },
  { match: /^\/api\/book\/articles$/, fresh: M, stale: 10 * M },
  { match: /^\/api\/book\/profiles$/, fresh: 30 * S, stale: 10 * M },
  { match: /^\/api\/club\/(teams|pairs)$/, fresh: 30 * S, stale: 10 * M },
  { match: /^\/api\/book\/quiz\/(fixes|rounds)$/, fresh: 30 * S, stale: 10 * M },
  { match: /^\/api\/book\/glossary$/, fresh: M, stale: 10 * M },
  // Others post often: reused only briefly (back from a post to the list), never shown stale
  { match: /^\/api\/forum\/(feed|latest)(\?|$)/, fresh: 20 * S, stale: 0 },
  { match: /^\/api\/forum\/boards\/[^/]+\/posts(\?|$)/, fresh: 20 * S, stale: 0 },
]

interface Entry {
  at: number
  data?: unknown
  pending?: Promise<unknown>
}

const entries = new Map<string, Entry>()
/** Bumped by every clear: an answer that set out before a change is not kept after it */
let generation = 0

export const ruleFor = (path: string) => RULES.find((r) => r.match.test(path))

/**
 * `load` through the cache when `path` has a rule; `key` adds what else tells answers apart (the
 * club). `now` is for tests.
 */
export function cachedGet<T>(path: string, key: string, load: () => Promise<T>, now = Date.now()): Promise<T> {
  const rule = ruleFor(path)
  if (!rule) return load()
  const id = `${key}|${path}`
  const entry = entries.get(id)
  const fetchNow = (): Promise<T> => {
    const started = generation
    const pending = load().then(
      (data) => {
        if (generation === started) entries.set(id, { at: Date.now(), data: structuredClone(data) })
        return data
      },
      (error: unknown) => {
        // A failure is not kept; an older answer stays for next time
        const was = entries.get(id)
        if (was?.pending === pending) {
          if (was.data !== undefined) entries.set(id, { at: was.at, data: was.data })
          else entries.delete(id)
        }
        throw error
      },
    )
    entries.set(id, { ...(entry ?? { at: 0 }), pending })
    return pending
  }
  if (entry?.pending && entry.data === undefined) return entry.pending.then((data) => structuredClone(data) as T)
  if (entry && entry.data !== undefined) {
    const age = now - entry.at
    // A copy: a page that sorts or edits what it got must not change the cache
    if (age < rule.fresh) return Promise.resolve(structuredClone(entry.data) as T)
    if (age < rule.fresh + rule.stale) {
      if (!entry.pending) void fetchNow().catch(() => undefined)
      return Promise.resolve(structuredClone(entry.data) as T)
    }
  }
  return fetchNow()
}

/** Fetches `path` into the cache ahead of the page that will read it (hover on a link) */
export function warm(path: string, key: string, load: () => Promise<unknown>) {
  if (ruleFor(path)) void cachedGet(path, key, load).catch(() => undefined)
}

/** After any change made through the API, or a change of club or account */
export function clearRequestCache() {
  generation++
  entries.clear()
}
