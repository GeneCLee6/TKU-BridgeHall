import { lang } from './i18n.ts'

/**
 * index.html is written in Chinese; in English the tab title, description, home-screen name and
 * web app manifest are swapped for English ones before the first render (<html lang> is set by
 * lib/i18n.ts itself).
 */
export function applyDocumentLanguage() {
  if (lang !== 'en') return
  document.title = 'TKU BridgeHall'
  const set = (selector: string, attribute: string, value: string) =>
    document.querySelector(selector)?.setAttribute(attribute, value)
  set('meta[name="description"]', 'content', "TKU BridgeHall: the Tamkang University Bridge Club's system handbook and tables")
  set('meta[name="apple-mobile-web-app-title"]', 'content', 'BridgeHall')
  set('link[rel="manifest"]', 'href', '/manifest.en.webmanifest')
}
