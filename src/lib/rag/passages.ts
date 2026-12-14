import { formatCall } from '../calls.ts'
import { walkSections } from '../sections.ts'
import type { AuctionCall, Block, Convention, RuleItem, Section } from '../../types/convention.ts'

/**
 * A section as plain text for the model (問手冊, E12). The search index keeps a section's bids and
 * meanings in separate fields, which is enough to find it but loses which meaning goes with which
 * bid; the model needs the pairs, so the passage is rendered from the convention itself: each
 * response row as 「2♣：meaning」, rules as a numbered list, auctions, hands and 待確認 notes.
 * Words are the handbook's own, unchanged (CLAUDE.md rule 1); only `**` emphasis is dropped.
 */

/** A passage longer than this is cut (with a note), so one huge section cannot run up a question's cost */
export const MAX_PASSAGE_CHARS = 3000

/** Below this much text of its own, a section also shows its subsections (it is a heading over them) */
const THIN_SECTION_CHARS = 200

const plain = (text: string) => text.replace(/\*\*/g, '')

const pendingNote = (pending?: string) => (pending ? `〔待確認：${plain(pending)}〕` : '')

const callText = (call: AuctionCall) =>
  typeof call === 'string' ? formatCall(call) || '—' : `${formatCall(call.call)}（${plain(call.note ?? '')}）`

function ruleLines(items: RuleItem[], ordered: boolean, depth = 0): string[] {
  return items.flatMap((item, i) => [
    `${'  '.repeat(depth)}${ordered ? `${i + 1}.` : '-'} ${plain(item.text)}${pendingNote(item.pending)}`,
    ...ruleLines(item.children ?? [], ordered, depth + 1),
  ])
}

export function blockLines(block: Block): string[] {
  switch (block.kind) {
    case 'paragraph':
      return [`${plain(block.text)}${pendingNote(block.pending)}`]
    case 'note':
      return [`注意：${plain(block.text)}`]
    case 'rules':
      return ruleLines(block.items, Boolean(block.ordered))
    case 'responses': {
      const lines: string[] = []
      if (block.caption) lines.push(`表：${plain(block.caption)}`)
      if (block.auction) {
        const { seats, calls } = block.auction
        lines.push(`叫牌過程：${calls.map((call, i) => `${seats[i % 4]} ${callText(call)}`).join('，')}`)
      }
      for (const row of block.rows)
        lines.push(
          `- ${formatCall(row.call)}：${plain(row.meaning)}${row.note ? `（${plain(row.note)}）` : ''}${pendingNote(row.pending)}`,
        )
      return lines
    }
    case 'hand': {
      const { spades, hearts, diamonds, clubs } = block.hand
      return [`牌例${block.label ? `（${plain(block.label)}）` : ''}：♠${spades || '-'} ♥${hearts || '-'} ♦${diamonds || '-'} ♣${clubs || '-'}`]
    }
    case 'intro':
      return [
        block.why && `為什麼用它：${plain(block.why)}`,
        block.when && `什麼時候用：${plain(block.when)}`,
        ...(block.pitfalls ?? []).map((p) => `常見錯誤：${plain(p)}`),
      ].filter((line): line is string => Boolean(line))
  }
}

function sectionLines(section: Section, withChildren: boolean): string[] {
  const lines = [
    ...(section.summary ? [`摘要：${plain(section.summary)}`] : []),
    ...(section.pending ? [pendingNote(section.pending)] : []),
    ...(section.blocks ?? []).flatMap(blockLines),
  ]
  if (withChildren)
    for (const child of section.children ?? []) lines.push(`【${child.title}】`, ...sectionLines(child, true))
  return lines
}

const cap = (text: string) =>
  text.length <= MAX_PASSAGE_CHARS ? text : `${text.slice(0, MAX_PASSAGE_CHARS)}\n（以下省略）`

/**
 * The passage for a record: the section `sectionId` of the convention with its place in the book,
 * or, without `sectionId`, the convention's names, summary and list of sections. Undefined when the
 * section does not exist (the index is older than the content).
 */
export function renderPassage(convention: Convention, sectionId?: string): string | undefined {
  const head = `特約：${convention.nameZh}（${convention.nameEn}）`
  if (!sectionId) {
    const titles: string[] = []
    walkSections(convention.sections, (s, ancestors) => titles.push(`${'  '.repeat(ancestors.length)}- ${s.title}`))
    return cap(
      [head, convention.aliases?.length ? `別名：${convention.aliases.join('、')}` : '', `摘要：${plain(convention.summary)}`, '段落：', ...titles]
        .filter(Boolean)
        .join('\n'),
    )
  }
  let found: { section: Section; ancestors: Section[] } | undefined
  walkSections(convention.sections, (section, ancestors) => {
    if (section.id === sectionId) found = { section, ancestors }
  })
  if (!found) return undefined
  const { section, ancestors } = found
  const trail = [...ancestors, section].map((s) => s.title).join(' › ')
  const own = sectionLines(section, false)
  const body = own.join('\n').length < THIN_SECTION_CHARS ? sectionLines(section, true) : own
  return cap([head, `段落：${trail}`, ...body].join('\n'))
}

/** Every section of every convention, for the eval's full-context baseline (scripts/rag-eval.ts) */
export function allPassages(conventions: Convention[]): { slug: string; sectionId?: string; label: string; text: string }[] {
  return conventions.flatMap((c) => {
    const out: { slug: string; sectionId?: string; label: string; text: string }[] = []
    walkSections(c.sections, (s, ancestors) => {
      const text = [`特約：${c.nameZh}（${c.nameEn}）`, `段落：${[...ancestors, s].map((a) => a.title).join(' › ')}`, ...sectionLines(s, false)].join('\n')
      out.push({ slug: c.slug, sectionId: s.id, label: [c.nameZh, ...ancestors.map((a) => a.title), s.title].join(' › '), text })
    })
    return out
  })
}
