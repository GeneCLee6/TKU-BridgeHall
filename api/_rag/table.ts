import type { SearchIndex } from '../../src/lib/search.ts'
import type { Convention, ConventionMeta } from '../../src/types/convention.ts'

/**
 * 問手冊's way to TKU BridgeTable's Worker (E12), which holds the accounts and the handbook
 * (ARCHITECTURE.md §4, §4.2). The function runs on this site's domain, so the browser sends it the
 * member's session cookie; it passes the cookie (and the club, `X-Club-Id`) on to the Worker, which
 * decides who the member is and answers only members, exactly as it does for the pages. Nothing
 * about accounts is reimplemented here.
 */

/** Production's Worker; `TABLE_URL` points elsewhere (a local BridgeTable, as in vite.config.ts) */
export const DEFAULT_TABLE_URL = 'https://tku-bridge-table.genelee-pro.workers.dev'

/**
 * The parts of the Worker's answers read here. src/lib/api.ts has the full types (Me, BookManifest,
 * BookEntry), but it is browser code (it reads the page's club and uses DOM types), so the server
 * declares the few fields it needs; they are a subset of those, checked by the shape tests.
 */
export interface Member {
  id: string
  clubId?: string
}

export interface Manifest {
  version: number
  entries: { slug: string; version: number; meta: ConventionMeta | null }[]
  builtin?: ConventionMeta[]
}

export class TableError extends Error {
  readonly status: number
  constructor(path: string, status: number) {
    super(`BridgeTable ${path}: ${status}`)
    this.status = status
  }
}

export interface TableClient {
  /** The signed-in member, or null when the cookie is missing or no longer valid */
  me(): Promise<Member | null>
  searchIndex(): Promise<SearchIndex>
  manifest(): Promise<Manifest>
  /** A built-in convention's content; undefined when there is none */
  builtin(slug: string): Promise<Convention | undefined>
  /** A convention's published online version; undefined when there is none */
  online(slug: string): Promise<Convention | undefined>
}

/** Only these request headers go on to the Worker */
const FORWARDED = ['cookie', 'x-club-id'] as const

export function tableClient(
  baseUrl: string,
  incoming: Record<string, string | string[] | undefined>,
  fetcher: typeof fetch = fetch,
): TableClient {
  const headers: Record<string, string> = { Accept: 'application/json' }
  for (const name of FORWARDED) {
    const value = incoming[name]
    if (value) headers[name] = Array.isArray(value) ? value.join('; ') : value
  }
  const base = baseUrl.replace(/\/$/, '')
  const get = async <T>(path: string, missing?: number[]): Promise<T | undefined> => {
    const response = await fetcher(`${base}${path}`, { headers })
    if (missing?.includes(response.status)) return undefined
    if (!response.ok) throw new TableError(path, response.status)
    return (await response.json()) as T
  }
  const isConvention = (value: unknown): value is Convention =>
    typeof value === 'object' && value !== null && typeof (value as Convention).slug === 'string' && Array.isArray((value as Convention).sections)
  return {
    me: async () => (await get<{ user: Member }>('/api/me', [401, 403]))?.user ?? null,
    searchIndex: async () => (await get<SearchIndex>('/api/book/search-index'))!,
    manifest: async () => (await get<Manifest>('/api/book/manifest'))!,
    builtin: async (slug) => {
      const convention = (await get<{ convention: unknown }>(`/api/book/builtin/${encodeURIComponent(slug)}`, [404]))?.convention
      return isConvention(convention) ? convention : undefined
    },
    online: async (slug) => {
      // Online content is not trusted (RULES.md §1): anything without sections is skipped
      const convention = (await get<{ entry: { convention: unknown } }>(`/api/book/content/${encodeURIComponent(slug)}`, [404]))?.entry.convention
      return isConvention(convention) ? convention : undefined
    },
  }
}
