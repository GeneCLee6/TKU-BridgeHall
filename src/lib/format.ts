import { intlLocale } from './i18n.ts'

/** 2026/10/23 14:05, in Taiwan's way of writing dates */
export function formatDateTime(ms: number): string {
  return new Intl.DateTimeFormat(intlLocale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(ms)
}

/** A day of the month, short: 10/26 in Chinese, 26/10 in English (en-AU) */
export function formatMonthDay(ms: number): string {
  return new Intl.DateTimeFormat(intlLocale, { month: 'numeric', day: 'numeric' }).format(ms)
}

/** Today as an ISO date (2026-10-23), in local time */
export function today(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}
