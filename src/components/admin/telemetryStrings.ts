import type { BookClientError } from '../../lib/api.ts'
import { localized, type Widen } from '../../lib/i18n.ts'

/**
 * Text of the admin page's 錯誤回報 (e10-t06) and 使用統計 (e10-t07) panels. Only the admin page
 * (lazy) imports it, so it stays out of the home page's JavaScript.
 */
const telemetryStringsZh = {
  errorsTitle: '錯誤回報',
  errorsIntro: '讀者的瀏覽器出錯時自動回報，最近 100 筆、最新的在前；同樣的錯誤合併計次。不含帳號，頁面不含網址參數與編號。',
  noErrors: '目前沒有錯誤回報',
  at: '最後發生',
  kind: '種類',
  kinds: { error: '程式錯誤', rejection: '未處理的非同步錯誤', boundary: '頁面無法顯示' } satisfies Record<
    BookClientError['kind'],
    string
  >,
  message: '訊息',
  count: '次數',
  page: '頁面',
  version: '版本',
  source: '位置：',
  stack: '呼叫堆疊',
  clear: '清空',
  confirmClear: '確定清空全部錯誤回報？',
  cleared: '已清空',

  analyticsTitle: '使用統計',
  analyticsIntro: '匿名統計：不含帳號、制度集與隊伍；讀者可以在個人設定關閉，瀏覽器要求不追蹤時預設關閉。',
  analyticsOff: '社團已關閉匿名分析：讀者的瀏覽器不再收集新資料，下面是關閉前的統計。',
  clubSwitch: '社團開啟匿名分析',
  clubSwitchHint: '只有管理員能切換。這個開關橋館與牌桌共用：關閉後伺服器丟掉橋館所有新的使用事件，牌桌的使用統計也會停止；錯誤回報不受影響。',
  weekly: '每週',
  visitors: '活躍人數',
  pages: '瀏覽數',
  weeklyTable: (weekly: string, visitors: string, pages: string) => `${weekly}${visitors}與${pages}（表格）`,
  visitorsHint: '每個瀏覽器每週一個隨機代號，同一人換裝置會算兩次。',
  weekOf: (monday: string) => `${monday.slice(5).replace('-', '/')} 起`,
  week: '週（週一起）',
  last28: '最近 28 天',
  topConventions: '熱門特約',
  views: '瀏覽',
  topSearches: '熱門搜尋',
  query: '搜尋詞',
  times: '次數',
  none: '還沒有資料',
  profileSwitches: '制度集切換',
  quiz: '練習答題',
  quizSummary: (answered: number, correct: number) =>
    answered ? `${answered} 題，答對 ${correct} 題（${Math.round((correct / answered) * 100)}%）` : '0 題',
  timesCount: (n: number) => `${n} 次`,
}

const telemetryStringsEn: Widen<typeof telemetryStringsZh> = {
  errorsTitle: 'Error reports',
  errorsIntro: "Sent automatically when a reader's browser hits an error: the latest 100, newest first; identical errors are counted together. No accounts; pages without query parameters or IDs.",
  noErrors: 'No error reports',
  at: 'Last seen',
  kind: 'Kind',
  kinds: { error: 'Script error', rejection: 'Unhandled async error', boundary: 'Page could not render' },
  message: 'Message',
  count: 'Count',
  page: 'Page',
  version: 'Version',
  source: 'Location: ',
  stack: 'Stack trace',
  clear: 'Clear',
  confirmClear: 'Clear every error report?',
  cleared: 'Cleared',

  analyticsTitle: 'Usage statistics',
  analyticsIntro: 'Anonymous statistics: no accounts, profiles or teams. Readers can turn them off in personal settings; they are off by default when the browser asks not to be tracked.',
  analyticsOff: "The club has turned off anonymous analytics: readers' browsers no longer collect anything; below are the statistics from before.",
  clubSwitch: 'Club anonymous analytics on',
  clubSwitchHint: "Only admins can switch this. BridgeHall and BridgeTable share it: when off, the server drops every new BridgeHall usage event and BridgeTable's statistics stop too; error reports are not affected.",
  weekly: 'Weekly ',
  visitors: 'active readers',
  pages: 'page views',
  weeklyTable: (weekly: string, visitors: string, pages: string) => `${weekly}${visitors} and ${pages} (table)`,
  visitorsHint: 'Each browser gets a random ID per week; one person on two devices counts twice.',
  weekOf: (monday: string) => `From ${monday.slice(8)}/${monday.slice(5, 7)}`,
  week: 'Week (from Monday)',
  last28: 'Last 28 days',
  topConventions: 'Top conventions',
  views: 'Views',
  topSearches: 'Top searches',
  query: 'Search',
  times: 'Count',
  none: 'No data yet',
  profileSwitches: 'Profile switches',
  quiz: 'Practice answers',
  quizSummary: (answered: number, correct: number) =>
    answered ? `${answered} answered, ${correct} correct (${Math.round((correct / answered) * 100)}%)` : '0 answered',
  timesCount: (n: number) => `${n} ${n === 1 ? 'time' : 'times'}`,
}

export const telemetryStrings = localized('telemetryStrings', { 'zh-TW': telemetryStringsZh, en: telemetryStringsEn })
