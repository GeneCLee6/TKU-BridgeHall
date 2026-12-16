import { api } from './lib/api.ts'

/**
 * The code of the site's main sections, loaded ahead of time (2026-12-15). Before, the first visit
 * to 叢書, 學習, 練習, 討論區 or 隊伍 waited for its chunk, and only then started fetching its data,
 * one after the other. Now:
 *
 * - hovering, focusing or touching a header link (SiteNav) starts its chunk and the lists the page
 *   reads, which lib/requestCache.ts then hands the page at once;
 * - once the first page is up and the browser is idle, the sections' chunks load in the
 *   background (not on Save-Data or a 2G connection).
 *
 * App.tsx's `lazy()` pages use these same functions, so a chunk is never fetched twice.
 */
export const chunks = {
  library: () => import('./pages/LibraryPage.tsx'),
  learn: () => import('./pages/LearnPages.tsx'),
  practice: () => import('./pages/PracticePage.tsx'),
  forum: () => import('./forum/ForumPages.tsx'),
  teams: () => import('./pages/TeamsPage.tsx'),
  convention: () => import('./pages/ConventionPage.tsx'),
  book: () => import('./pages/BookPage.tsx'),
  account: () => import('./pages/AccountPage.tsx'),
}

type Section = keyof typeof chunks

/** What each section's first screen reads from the Worker (the cached lists only) */
const data: Partial<Record<Section, () => Promise<unknown>[]>> = {
  learn: () => [import('./lib/learning.ts').then((m) => Promise.all([m.learningApi.paths(), m.learningApi.progress()]))],
  practice: () => [
    import('./lib/learning.ts').then((m) => m.learningApi.paths()),
    import('./lib/quizRecords.ts').then((m) => Promise.all([m.quizApi.rounds(), m.quizApi.fixes()])),
  ],
  forum: () => [
    import('./lib/forumApi.ts').then((m) => Promise.all([m.forumApi.boards(), m.forumApi.tags(), m.forumApi.latest()])),
    api.club.members(),
  ],
  teams: () => [api.club.teams(), api.club.members(), api.club.pairs()],
}

/** The section a path belongs to */
export function sectionOf(path: string): Section | undefined {
  if (path.startsWith('/library')) return 'library'
  if (path.startsWith('/learn')) return 'learn'
  if (path.startsWith('/practice')) return 'practice'
  if (path.startsWith('/forum')) return 'forum'
  if (path.startsWith('/teams') || path.startsWith('/pairs')) return 'teams'
  if (path.startsWith('/c/')) return 'convention'
  if (path === '/book') return 'book'
  if (path === '/account') return 'account'
  return undefined
}

const started = new Set<string>()

/** Starts loading the page at `path` and the lists it reads; harmless to call again */
export function prefetchPath(path: string) {
  const section = sectionOf(path)
  if (!section) return
  if (!started.has(section)) {
    started.add(section)
    void chunks[section]().catch(() => started.delete(section))
  }
  // The cache decides whether anything is fetched (fresh answers are not asked for again)
  for (const p of data[section]?.() ?? []) void p.catch(() => undefined)
}

/** After the first page: the sections' code, when the browser has nothing else to do */
export function prefetchWhenIdle() {
  // Component tests render the app many times; loading every section's code there is only noise
  if (typeof window === 'undefined' || import.meta.env.MODE === 'test') return
  const connection = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection
  if (connection?.saveData || /2g/.test(connection?.effectiveType ?? '')) return
  const idle = (fn: () => void) => {
    // The page may be gone by the time a chunk arrives (a test's DOM torn down): then stop
    if (typeof window === 'undefined') return
    if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(fn, { timeout: 5000 })
    else setTimeout(fn, 2000)
  }
  const queue: Section[] = ['convention', 'forum', 'library', 'learn', 'practice', 'teams']
  const next = () => {
    const section = queue.shift()
    if (!section) return
    if (!started.has(section)) {
      started.add(section)
      void chunks[section]().then(() => idle(next), () => idle(next))
    } else idle(next)
  }
  idle(next)
}
