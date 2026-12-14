import { createHash } from 'node:crypto'
import { buildRecords, isSearchIndex, type SearchRecord } from '../../src/lib/search.ts'
import { buildBm25Index, type Bm25Index } from '../../src/lib/rag/retrieve.ts'
import type { Convention } from '../../src/types/convention.ts'
import type { TableClient } from './table.ts'

/**
 * The handbook as 問手冊 searches it (E12): the Worker's search index of the built-in conventions
 * (one record per section), with the conventions changed online put in as the search box does
 * (lib/search.ts `mergeIndex`): a hidden one is left out, a changed or added one gets records built
 * from its published content. Answers follow the club's version (社團版), not a reader's profile.
 *
 * Kept in memory for a few minutes per club, so a question costs the Worker two requests (who is
 * asking, and the sections to send) rather than the whole index every time.
 */
export interface Corpus {
  /** Changes whenever the content does: part of the answer cache's key, so an edit is never answered from an old cache */
  version: string
  index: Bm25Index
  /**
   * A convention's content, loaded (with the asking member's cookie, `table`) when one of its
   * sections is first retrieved, then kept with the corpus
   */
  convention(slug: string, table: TableClient): Promise<Convention | undefined>
}

const TTL_MS = 5 * 60 * 1000
const cached = new Map<string, { corpus: Corpus; until: number }>()

export async function loadCorpus(table: TableClient, club: string, now = Date.now()): Promise<Corpus> {
  const hit = cached.get(club)
  if (hit && hit.until > now) return hit.corpus
  const [index, manifest] = await Promise.all([table.searchIndex(), table.manifest()])
  if (!isSearchIndex(index)) throw new Error('bad search index')

  const online = new Map(manifest.entries.map((e) => [e.slug, e]))
  const builtin = (manifest.builtin ?? []).map((m) => m.slug)
  const added = manifest.entries.filter((e) => e.meta && !builtin.includes(e.slug)).map((e) => e.slug)
  const bySlug = new Map<string, SearchRecord[]>()
  for (const r of index.records) bySlug.set(r.slug, [...(bySlug.get(r.slug) ?? []), r])

  const contents = new Map<string, Promise<Convention | undefined>>()
  const convention = (slug: string, by: TableClient) => {
    if (!contents.has(slug)) {
      const load = online.has(slug) ? by.online(slug) : by.builtin(slug)
      // A failed load is tried again next time rather than remembered
      contents.set(slug, load.catch((e) => (contents.delete(slug), Promise.reject(e))))
    }
    return contents.get(slug)!
  }

  // Catalogue order, as the search box keeps it; changed ones loaded in parallel
  const perSlug = await Promise.all(
    [...builtin, ...added].map(async (slug): Promise<SearchRecord[]> => {
      const entry = online.get(slug)
      if (!entry) return bySlug.get(slug) ?? []
      if (!entry.meta) return []
      const content = await convention(slug, table).catch(() => undefined)
      return buildRecords([content ?? entry.meta])
    }),
  )
  const records = perSlug.flat()

  const version = createHash('sha256')
    .update(JSON.stringify({ v: manifest.version, entries: manifest.entries.map((e) => `${e.slug}@${e.version}`) }))
    .update(JSON.stringify(index.records))
    .digest('hex')
    .slice(0, 16)
  const corpus: Corpus = { version, index: buildBm25Index(records), convention }
  cached.set(club, { corpus, until: now + TTL_MS })
  return corpus
}

/** Tests start from an empty cache */
export const clearCorpusCache = () => cached.clear()
