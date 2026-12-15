import type { EbookLicense } from '../lib/ebooks.ts'
import { localized, type Widen } from '../lib/i18n.ts'

/**
 * Text for the e-book pages (E5 e5-t09～e5-t11, e5-t15). Only those pages import it (lazy), so it
 * stays out of the home page's JavaScript.
 */
const ebookStringsZh = {
  listTitle: '電子書',
  listIntro: '社團的講義與學長寫的書，直接在站內閱讀。',
  empty: '還沒有電子書。',
  loadFailed: '載不到電子書',
  filesOff: '電子書的檔案空間還沒開通，請聯絡管理員。',
  byAuthors: (authors: string[]) => authors.join('、'),
  pagesCount: (n: number) => `${n} 頁`,
  year: (y: number) => `${y} 年`,
  noCover: '沒有封面',
  back: '電子書',
  library: '叢書',
  read: '閱讀',
  notFound: '找不到這本書。',
  fileMissing: '這本書的檔案現在讀不到（檔案空間未開通或已移除）。',

  licenses: {
    // The same words as the articles' (libraryStrings.licenses)
    own: '社團自撰',
    permitted: '經授權轉載',
    'members-only': '僅社員可看',
  } satisfies Record<EbookLicense, string>,
  // The whole site is for members (2026-10-29), so a license only says where the book comes from
  licenseHints: {
    own: '社員自己寫的',
    permitted: '已取得作者或出版者同意',
    'members-only': '舊的分類；全站已改成登入才能看，和其他兩種一樣',
  } satisfies Record<EbookLicense, string>,
  licenseLabel: '授權',

  // Upload and edit (reviewers)
  uploadTitle: '上傳電子書',
  uploadIntro: '只收 PDF，最大 50 MB；太大的請先壓縮。不放未取得授權的商業書籍，違反授權的書會由幹部下架。',
  fields: {
    file: 'PDF 檔',
    replaceFile: '換新的 PDF（選填）',
    title: '書名',
    authors: '作者（多位以「、」分隔）',
    series: '系列（例如：主打、防守、社課講義）',
    year: '年代（西元，選填）',
    pages: '頁數（選填）',
    cover: '封面圖片（選填）',
    license: '授權',
    licensePick: '請選擇',
  },
  problems: {
    title: '請填書名',
    authors: '請填作者',
    series: '請填系列',
    license: '請選擇授權',
    year: '年代要是 1900 到 2100 的西元年',
    pages: '頁數要是正整數',
    file: '請選擇 PDF 檔',
    type: '只能上傳 PDF',
    size: 'PDF 超過 50 MB，請先壓縮',
    coverType: '封面只能是 JPEG、PNG 或 WebP 圖片',
  } as Record<string, string>,
  uploading: (percent: number) => `上傳中… ${percent}%`,
  coverUploading: '上傳封面…',
  saving: '儲存中…',
  upload: '上傳',
  save: '儲存',
  saved: '已儲存。',
  uploaded: (title: string) => `已上傳《${title}》。`,
  edit: '編輯資料',
  cancel: '取消',
  remove: '下架並刪除',
  removeConfirm: (title: string) => `確定下架《${title}》？PDF 檔會一起刪除，無法復原。`,
  removed: '已下架。',

  // The bucket (e5-t15)
  usage: (used: string, max: string) => `檔案空間已用 ${used}／${max}`,
  usageWarn: '檔案空間已超過 8 GB，快到免費上限，請清理用不到的電子書或圖片。',

  // The reader (e5-t10)
  reader: {
    loading: '載入 PDF…',
    failed: '這個 PDF 打不開。',
    prev: '上一頁',
    next: '下一頁',
    page: '頁碼',
    of: (n: number) => `／ ${n}`,
    fullscreen: '全螢幕',
    exitFullscreen: '離開全螢幕',
    zoomIn: '放大',
    zoomOut: '縮小',
    label: (title: string) => `《${title}》閱讀器`,
  },
}

const ebookStringsEn: Widen<typeof ebookStringsZh> = {
  listTitle: 'E-books',
  listIntro: "The club's handouts and books written by senior members, read right here on the site.",
  empty: 'No e-books yet.',
  loadFailed: 'The e-books could not be loaded',
  filesOff: 'File storage for e-books is not set up yet; contact an admin.',
  byAuthors: (authors: string[]) => authors.join(', '),
  pagesCount: (n: number) => `${n} ${n === 1 ? 'page' : 'pages'}`,
  year: (y: number) => `${y}`,
  noCover: 'No cover',
  back: 'E-books',
  library: 'Library',
  read: 'Read',
  notFound: 'This book was not found.',
  fileMissing: "This book's file cannot be read now (storage not set up or the file was removed).",

  licenses: {
    own: 'Written by the club',
    permitted: 'Reprinted with permission',
    'members-only': 'Members only',
  },
  licenseHints: {
    own: 'Written by members',
    permitted: 'With the author’s or publisher’s permission',
    'members-only': 'An old category; the whole site now needs a sign-in, like the other two',
  },
  licenseLabel: 'Licence',

  uploadTitle: 'Upload an e-book',
  uploadIntro: 'PDF only, up to 50 MB; compress larger files first. No commercial books without permission; officers take down books that break a licence.',
  fields: {
    file: 'PDF file',
    replaceFile: 'Replace the PDF (optional)',
    title: 'Title',
    authors: 'Authors (separate several with “、”)',
    series: 'Series (e.g. declarer play, defence, club lessons)',
    year: 'Year (optional)',
    pages: 'Pages (optional)',
    cover: 'Cover picture (optional)',
    license: 'Licence',
    licensePick: 'Choose one',
  },
  problems: {
    title: 'Enter a title',
    authors: 'Enter the authors',
    series: 'Enter a series',
    license: 'Choose a licence',
    year: 'The year must be between 1900 and 2100',
    pages: 'Pages must be a positive whole number',
    file: 'Choose a PDF file',
    type: 'Only PDFs can be uploaded',
    size: 'The PDF is over 50 MB; compress it first',
    coverType: 'The cover must be a JPEG, PNG or WebP picture',
  },
  uploading: (percent: number) => `Uploading… ${percent}%`,
  coverUploading: 'Uploading cover…',
  saving: 'Saving…',
  upload: 'Upload',
  save: 'Save',
  saved: 'Saved.',
  uploaded: (title: string) => `Uploaded “${title}”.`,
  edit: 'Edit details',
  cancel: 'Cancel',
  remove: 'Take down and delete',
  removeConfirm: (title: string) => `Take down “${title}”? The PDF is deleted too and cannot be recovered.`,
  removed: 'Taken down.',

  usage: (used: string, max: string) => `File storage used: ${used} / ${max}`,
  usageWarn: 'File storage is over 8 GB, close to the free limit; clean up e-books or pictures no longer needed.',

  reader: {
    loading: 'Loading PDF…',
    failed: 'This PDF cannot be opened.',
    prev: 'Previous page',
    next: 'Next page',
    page: 'Page',
    of: (n: number) => `/ ${n}`,
    fullscreen: 'Full screen',
    exitFullscreen: 'Exit full screen',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    label: (title: string) => `Reader for “${title}”`,
  },
}

export const ebookStrings = localized('ebookStrings', { 'zh-TW': ebookStringsZh, en: ebookStringsEn })
