import type { SearchRecord } from '../search.ts'
import { conventionPath, sectionPath } from '../sections.ts'
import type { Convention } from '../../types/convention.ts'
import { renderPassage } from './passages.ts'
import type { RagSource } from './types.ts'

/**
 * The retrieved records as the model's numbered sources and their passages (問手冊, E12), shared by
 * the endpoint and the eval so both send the model the same thing. A record whose convention or
 * section cannot be found (the index is older than the content) is skipped and the rest renumbered.
 */
export function sourcesFromRecords(
  records: Pick<SearchRecord, 'slug' | 'sectionId' | 'label'>[],
  conventionOf: (slug: string) => Convention | undefined,
): { sources: RagSource[]; passages: string[] } {
  const sources: RagSource[] = []
  const passages: string[] = []
  for (const record of records) {
    const convention = conventionOf(record.slug)
    const text = convention && renderPassage(convention, record.sectionId)
    if (!text) continue
    sources.push({
      n: sources.length + 1,
      slug: record.slug,
      ...(record.sectionId && { sectionId: record.sectionId }),
      label: record.label,
      path: record.sectionId ? sectionPath(record.slug, record.sectionId) : conventionPath(record.slug),
    })
    passages.push(text)
  }
  return { sources, passages }
}

/** A source's id as the eval files write it: `slug/sectionId`, or `slug` */
export const sourceId = (source: Pick<RagSource, 'slug' | 'sectionId'>) =>
  source.sectionId ? `${source.slug}/${source.sectionId}` : source.slug
