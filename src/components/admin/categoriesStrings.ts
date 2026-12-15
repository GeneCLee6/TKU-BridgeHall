import { localized, type Widen } from '../../lib/i18n.ts'
/** The admin page's 分類 panel copy (split out of src/strings.ts so the first page does not carry it, e10-t21) */
// 社團管理 → 分類 (editors with bookEdit too)
const categoriesStringsZh = {
  title: '分類',
  intro:
    '目錄與首頁依這裡的分類分組，編輯器的分類選單也是這一份。改名、排序、新增或刪除之後按「儲存分類」，大家重新整理就會看到。',
  bundled: '目前用的是網站內建的分類；第一次儲存後改用線上這一份。',
  updated: (name: string, time: string) => `最後由 ${name} 在 ${time} 修改`,
  name: '名稱',
  description: '說明',
  conventions: '特約數',
  order: '排序',
  nameOf: (label: string) => `「${label || '新分類'}」的名稱`,
  descriptionOf: (label: string) => `「${label || '新分類'}」的說明`,
  up: (label: string) => `把「${label}」往上移`,
  down: (label: string) => `把「${label}」往下移`,
  remove: (label: string) => `刪除「${label}」`,
  inUse: (n: number) => `裡面還有 ${n} 個特約，先在編輯器把它們改到別的分類才能刪除`,
  add: '新增分類',
  newName: '新分類的名稱',
  newDescription: '說明（選填）',
  save: '儲存分類',
  undo: '放棄修改',
  unsaved: '有尚未儲存的修改。',
  nameRequired: '每個分類都要有名稱。',
  tooMany: (max: number) => `分類最多 ${max} 個。`,
  reload: '重新載入',
} as const

const categoriesStringsEn: Widen<typeof categoriesStringsZh> = {
  title: 'Categories',
  intro:
    "The contents and the home page are grouped by these categories, and so is the editor's category menu. After renaming, reordering, adding or deleting, press “Save categories”; everyone sees it after reloading.",
  bundled: "These are the site's built-in categories; the first save switches to an online copy.",
  updated: (name: string, time: string) => `Last changed by ${name} at ${time}`,
  name: 'Name',
  description: 'Description',
  conventions: 'Conventions',
  order: 'Order',
  nameOf: (label: string) => `Name of “${label || 'new category'}”`,
  descriptionOf: (label: string) => `Description of “${label || 'new category'}”`,
  up: (label: string) => `Move “${label}” up`,
  down: (label: string) => `Move “${label}” down`,
  remove: (label: string) => `Delete “${label}”`,
  inUse: (n: number) => `It still holds ${n} ${n === 1 ? 'convention' : 'conventions'}; move them to another category in the editor before deleting it`,
  add: 'Add category',
  newName: 'New category name',
  newDescription: 'Description (optional)',
  save: 'Save categories',
  undo: 'Discard changes',
  unsaved: 'There are unsaved changes.',
  nameRequired: 'Every category needs a name.',
  tooMany: (max: number) => `At most ${max} categories.`,
  reload: 'Reload',
}

export const categoriesStrings = localized('categoriesStrings', { 'zh-TW': categoriesStringsZh, en: categoriesStringsEn })
