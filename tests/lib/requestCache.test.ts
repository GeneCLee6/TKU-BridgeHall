import { describe, expect, it, vi } from 'vitest'
import { cachedGet, clearRequestCache, ruleFor } from '../../src/lib/requestCache.ts'

const later = (ms: number) => Date.now() + ms
const loader = <T,>(...answers: T[]) => {
  let n = 0
  return vi.fn((): Promise<T> => Promise.resolve(answers[Math.min(n++, answers.length - 1)]))
}

describe('the short-lived cache of the Worker’s lists (lib/requestCache.ts)', () => {
  it('keeps only the lists it has a rule for', async () => {
    expect(ruleFor('/api/club/members')).toBeDefined()
    expect(ruleFor('/api/forum/feed?page=2')).toBeDefined()
    expect(ruleFor('/api/me')).toBeUndefined()
    expect(ruleFor('/api/forum/posts/p1')).toBeUndefined()
    const load = loader({ user: 1 }, { user: 2 })
    await cachedGet('/api/me', '', load)
    expect(await cachedGet('/api/me', '', load)).toEqual({ user: 2 })
  })

  it('answers again from the cache while fresh, as a copy', async () => {
    const load = loader({ members: ['a'] }, { members: ['b'] })
    const first = await cachedGet<{ members: string[] }>('/api/club/members', '', load)
    first.members.push('changed by the page')
    expect(await cachedGet('/api/club/members', '', load)).toEqual({ members: ['a'] })
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('shares one request between calls made at the same time', async () => {
    const load = loader({ boards: [] })
    await Promise.all([cachedGet('/api/forum/boards', '', load), cachedGet('/api/forum/boards', '', load)])
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('shows a stale answer at once and fetches a new one for next time', async () => {
    const load = loader({ v: 1 }, { v: 2 })
    await cachedGet('/api/club/members', '', load)
    expect(await cachedGet('/api/club/members', '', load, later(5 * 60_000))).toEqual({ v: 1 })
    await vi.waitFor(() => expect(load).toHaveBeenCalledTimes(2))
    await Promise.resolve()
    expect(await cachedGet('/api/club/members', '', load)).toEqual({ v: 2 })
  })

  it('never shows the forum’s feed stale', async () => {
    const load = loader({ v: 1 }, { v: 2 })
    await cachedGet('/api/forum/feed', '', load)
    expect(await cachedGet('/api/forum/feed', '', load, later(30_000))).toEqual({ v: 2 })
  })

  it('keeps clubs apart, forgets everything on clear, and does not keep failures', async () => {
    const load = loader({ v: 1 }, { v: 2 }, { v: 3 })
    await cachedGet('/api/club/teams', 'tku', load)
    expect(await cachedGet('/api/club/teams', 'other', load)).toEqual({ v: 2 })
    clearRequestCache()
    expect(await cachedGet('/api/club/teams', 'tku', load)).toEqual({ v: 3 })
    clearRequestCache()
    const failing = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ v: 4 })
    await expect(cachedGet('/api/club/teams', '', failing)).rejects.toThrow('offline')
    expect(await cachedGet('/api/club/teams', '', failing)).toEqual({ v: 4 })
  })

  it('does not keep an answer that set out before a change', async () => {
    let resolve!: (v: unknown) => void
    const slow = vi.fn(() => new Promise((r) => (resolve = r)))
    const pending = cachedGet('/api/club/teams', '', slow)
    clearRequestCache()
    resolve({ v: 'old' })
    await pending
    const load = loader({ v: 'new' })
    expect(await cachedGet('/api/club/teams', '', load)).toEqual({ v: 'new' })
  })
})
