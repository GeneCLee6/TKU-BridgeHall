/**
 * Where 問手冊 keeps its counters and cached answers (E12): each member's questions today, the day's
 * spend, and answers by question. Two implementations behind one small interface:
 *
 * - **Upstash Redis over REST** when `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (or
 *   Vercel KV's `KV_REST_API_URL` / `KV_REST_API_TOKEN`) are set: shared by every serverless
 *   instance, so the quota and the budget are exact. Plain `fetch`, no client library.
 * - **Memory** otherwise: per instance, so a burst spread over several cold starts can go past the
 *   nominal limits. Good enough for development and a small club; the Anthropic Console's spend
 *   limit is the hard ceiling either way (docs/PRD/e12-handbook-qa.md, 「成本控管」).
 */
export interface RagStore {
  readonly kind: 'memory' | 'upstash'
  get(key: string): Promise<string | null>
  set(key: string, value: string, ttlSeconds: number): Promise<void>
  /** Adds `by` (may be negative) and returns the new value; the key expires `ttlSeconds` after it was created */
  incrBy(key: string, by: number, ttlSeconds: number): Promise<number>
}

export function memoryStore(now: () => number = Date.now): RagStore {
  const values = new Map<string, { value: string; expires: number }>()
  const live = (key: string) => {
    const entry = values.get(key)
    if (entry && entry.expires <= now()) values.delete(key)
    return values.get(key)
  }
  return {
    kind: 'memory',
    get: async (key) => live(key)?.value ?? null,
    set: async (key, value, ttl) => {
      values.set(key, { value, expires: now() + ttl * 1000 })
    },
    incrBy: async (key, by, ttl) => {
      const entry = live(key)
      const next = Number(entry?.value ?? 0) + by
      values.set(key, { value: String(next), expires: entry?.expires ?? now() + ttl * 1000 })
      return next
    },
  }
}

type Fetch = typeof fetch

/** Upstash's REST API: a command is a JSON array POSTed to the base URL, a pipeline to /pipeline */
export function upstashStore(url: string, token: string, fetcher: Fetch = fetch): RagStore {
  const base = url.replace(/\/$/, '')
  const call = async <T>(path: string, body: unknown): Promise<T> => {
    const response = await fetcher(`${base}${path}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!response.ok) throw new Error(`Upstash ${response.status}`)
    return (await response.json()) as T
  }
  return {
    kind: 'upstash',
    get: async (key) => (await call<{ result: string | null }>('', ['GET', key])).result,
    set: async (key, value, ttl) => {
      await call('', ['SET', key, value, 'EX', String(ttl)])
    },
    incrBy: async (key, by, ttl) => {
      // NX: the expiry is set when the counter is created, not pushed back by every increment
      const [incr] = await call<{ result: number }[]>('/pipeline', [
        ['INCRBY', key, String(by)],
        ['EXPIRE', key, String(ttl), 'NX'],
      ])
      return Number(incr.result)
    },
  }
}

/** The store the environment asks for */
export function storeFromEnv(env: Record<string, string | undefined>, fetcher: Fetch = fetch): RagStore {
  const url = env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL
  const token = env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN
  return url && token ? upstashStore(url, token, fetcher) : memoryStore()
}
