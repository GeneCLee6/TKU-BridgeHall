import { localized, type Widen } from '../lib/i18n.ts'
/**
 * The words of the compare page /profiles/:id/compare (E1 e1-t15, AC-1.7) and its links elsewhere.
 * Kept out of strings.ts, which is part of the home page's bundle (the JS budget, docs/NEXT.md).
 */
const profileCompareZh = {
  title: '與母制度集比較',
  loading: '正在比較…',
  scope: '層級',
  parent: '母制度集',
  /** The club's parent: the handbook as the club keeps it */
  handbook: '社團版原文（內建內容與線上版本）',
  intro: '只列出這個制度集自己的改動；上層制度集的改動請看母制度集的比較頁。',
  linkNote: '「到該段」開啟的手冊頁顯示的是你目前選用的制度集。',
  edit: '編輯制度集',
  /** The profile's convention card (e3-t05) */
  card: '看制度卡',
  empty: '這個制度集和母制度集完全相同：沒有不採用的特約，也沒有覆寫。',

  problemsTitle: '失效的覆寫與其他問題',
  problemsIntro: '下列項目找不到要改的地方，目前沒有作用；請在編輯器修正或刪除。',
  problem: {
    missingProfile: (id: string) => `找不到制度集「${id}」，改和社團預設比較。`,
    missingParent: (name: string, parentId: string) =>
      `「${name}」的母制度集「${parentId}」不存在或無法讀取，改以社團預設為母制度集。`,
    cycle: (name: string, parentId: string) => `「${name}」的母制度集「${parentId}」又繼承回自己，繼承在這裡中斷。`,
    unknownAdoption: (slug: string) => `採用設定指到不存在的特約「${slug}」。`,
    brokenOverride: { convention: '特約已不存在', section: '段落已不存在', row: '這一列已不存在' },
    brokenNote: { convention: '備忘的特約已不存在', section: '備忘的段落已不存在' },
  },
  overrideKind: { row: '改叫品意義', section: '整段改寫', meta: '改摘要或標籤' },
  /** Where a broken override pointed: 「段落 top · 第 2 個區塊第 1 列」 */
  place: (sectionId: string, block?: number, row?: number) =>
    `段落 ${sectionId}${block === undefined ? '' : ` · 第 ${block + 1} 個區塊第 ${(row ?? 0) + 1} 列`}`,

  adoptionsTitle: '採用與不採用',
  off: '不採用',
  on: '重新採用（母制度集不採用）',
  sameAsParent: '（母制度集也是如此）',

  overridesTitle: '覆寫',
  notPlayed: '這個制度集不採用此特約，下列覆寫暫時不生效。',
  before: '原文（母制度集）',
  after: '覆寫後',
  goTo: '到該段',
  goToConvention: '到這個特約',
  /** A row inside a section the same profile replaced has no row of the parent's to set against */
  inReplaced: '這一列在本制度集整段改寫的段落裡，原文見上方的整段改寫。',
  noSection: '母制度集沒有這一段。',
  summary: '摘要',
  tags: '標籤',
  noTags: '（無）',

  /** 建議統一 (e2-t08, AC-2.6): the captain suggests a partnership drop an override; the partners drop it */
  unify: {
    suggest: '建議統一',
    suggestLabel: (place: string) => `建議統一：${place}`,
    captainIntro: '你是這一隊的隊長：在覆寫旁按「建議統一」，會通知這對搭檔把那條覆寫改回隊伍的版本。',
    suggested: '已通知這對搭檔。',
    title: '隊長建議統一',
    intro: '隊長建議把下面這條覆寫改回隊伍的版本。改回會刪掉這條覆寫並存檔，其他覆寫不變。',
    revert: (parent: string) => `改回「${parent}」的版本`,
    readOnly: '只有這對搭檔能改回。',
    reverted: '已改回：這條覆寫已刪除。',
    revertNote: '依隊長建議改回隊伍版',
    gone: '隊長建議統一的那條覆寫已經不在了（可能已經改回）。',
  },
}

const profileCompareEn: Widen<typeof profileCompareZh> = {
  title: 'Compare with parent profile',
  loading: 'Comparing…',
  scope: 'Scope',
  parent: 'Parent profile',
  handbook: "The club's original (built-in content and online versions)",
  intro: "Only this profile's own changes are listed; see the parent profile's comparison for changes above it.",
  linkNote: '“Go to section” opens the handbook with the profile you are currently using.',
  edit: 'Edit profile',
  card: 'See convention card',
  empty: 'This profile is identical to its parent: no conventions dropped and no overrides.',

  problemsTitle: 'Broken overrides and other problems',
  problemsIntro: 'These items cannot find what they change and have no effect now; fix or delete them in the editor.',
  problem: {
    missingProfile: (id: string) => `Profile “${id}” was not found; comparing with the club default instead.`,
    missingParent: (name: string, parentId: string) =>
      `The parent “${parentId}” of “${name}” does not exist or cannot be read; using the club default as parent.`,
    cycle: (name: string, parentId: string) => `The parent “${parentId}” of “${name}” inherits back from it; the chain stops here.`,
    unknownAdoption: (slug: string) => `An adoption setting points to a convention that does not exist: “${slug}”.`,
    brokenOverride: { convention: 'Convention no longer exists', section: 'Section no longer exists', row: 'Row no longer exists' },
    brokenNote: { convention: "The note's convention no longer exists", section: "The note's section no longer exists" },
  },
  overrideKind: { row: 'Call meaning changed', section: 'Section rewritten', meta: 'Summary or tags changed' },
  place: (sectionId: string, block?: number, row?: number) =>
    `Section ${sectionId}${block === undefined ? '' : ` · block ${block + 1}, row ${(row ?? 0) + 1}`}`,

  adoptionsTitle: 'Adopted and dropped',
  off: 'Dropped',
  on: 'Adopted again (dropped by parent)',
  sameAsParent: '(same as the parent)',

  overridesTitle: 'Overrides',
  notPlayed: 'This profile does not play this convention, so these overrides have no effect for now.',
  before: 'Original (parent profile)',
  after: 'Overridden',
  goTo: 'Go to section',
  goToConvention: 'Go to convention',
  inReplaced: 'This row is in a section this profile rewrote; see the rewritten section above for the original.',
  noSection: 'The parent profile has no such section.',
  summary: 'Summary',
  tags: 'Tags',
  noTags: '(none)',

  unify: {
    suggest: 'Suggest unifying',
    suggestLabel: (place: string) => `Suggest unifying: ${place}`,
    captainIntro: "You captain this team: press “Suggest unifying” beside an override to ask this partnership to change it back to the team's version.",
    suggested: 'The partnership has been told.',
    title: 'Captain suggests unifying',
    intro: "The captain suggests changing the override below back to the team's version. Changing back deletes this override and saves; other overrides stay.",
    revert: (parent: string) => `Change back to “${parent}”`,
    readOnly: 'Only this partnership can change it back.',
    reverted: 'Changed back: the override was deleted.',
    revertNote: "Changed back to the team's version as the captain suggested",
    gone: 'The override the captain suggested unifying is gone (it may have been changed back already).',
  },
}

export const profileCompare = localized('profileCompare', { 'zh-TW': profileCompareZh, en: profileCompareEn })
