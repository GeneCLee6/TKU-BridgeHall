import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import { App } from '../../src/App.tsx'
import type { RagAnswerResponse, RagStatus } from '../../src/lib/rag/types.ts'
import { READER } from '../setup.ts'

const STATUS: RagStatus = {
  configured: true,
  model: 'claude-haiku-5-5',
  quota: { limit: 20, used: 3, remaining: 17 },
  budgetSpent: false,
  maxQuestionLength: 300,
}

const ANSWER: RagAnswerResponse = {
  answer: {
    kind: 'answered',
    segments: [
      { kind: 'text', text: '答叫 2♣ 是「測試意義甲：8點以上，問四張高花」' },
      { kind: 'cite', n: 2 },
      { kind: 'text', text: '。' },
    ],
    cited: [2],
    invalid: [],
    uncited: 0,
  },
  sources: [
    { n: 1, slug: 'fixture-alpha', sectionId: 'after-2c', label: '測試特約甲（虛構） › 2♣ 之後（測試）', path: '/c/fixture-alpha/after-2c' },
    { n: 2, slug: 'fixture-alpha', sectionId: 'responses', label: '測試特約甲（虛構） › 佔位答叫表（測試）', path: '/c/fixture-alpha/responses' },
  ],
  cached: false,
  model: 'claude-haiku-5-5',
  usage: { inputTokens: 4000, outputTokens: 300, cacheReadTokens: 0, cacheWriteTokens: 0 },
  costUsd: 0.00055,
  quota: { limit: 20, used: 4, remaining: 16 },
}

/** The Worker for /api/me, and this site's /api/rag answering with `answer` (or an error) */
function serve(answer: RagAnswerResponse | { status: number; body: object }, status: RagStatus = STATUS) {
  const posted: unknown[] = []
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    if (url === '/api/me') return Response.json({ user: READER })
    if (url === '/api/rag' && init?.method === 'POST') {
      posted.push(JSON.parse(String(init.body)))
      return 'status' in answer ? Response.json(answer.body, { status: answer.status }) : Response.json(answer)
    }
    if (url === '/api/rag') return Response.json(status)
    throw new TypeError('No API in component tests')
  })
  return posted
}

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )

beforeAll(() => import('../../src/pages/AskPage.tsx'), 60_000)

async function askQuestion(text: string) {
  const user = userEvent.setup()
  const box = await screen.findByRole('textbox', { name: '你的問題' })
  await user.type(box, text)
  await user.click(screen.getByRole('button', { name: '發問' }))
  return user
}

describe('問手冊 (E12)', () => {
  it('shows the quota, asks, and links every citation to its section', async () => {
    const posted = serve(ANSWER)
    renderAt('/ask')
    expect(await screen.findByText('今天還可以問 17 題（每天 20 題）', {}, { timeout: 5000 })).toBeInTheDocument()
    await askQuestion('1NT 開叫後答叫 2♣ 是什麼意思？')
    const answer = await screen.findByRole('region', { name: '回答' })
    const chip = within(answer).getByRole('link', { name: '出處 2：測試特約甲（虛構） › 佔位答叫表（測試）' })
    expect(chip).toHaveAttribute('href', '/c/fixture-alpha/responses')
    // Only the cited sections are listed
    expect(within(answer).getAllByRole('link', { name: /佔位答叫表/ })).toHaveLength(2)
    expect(within(answer).queryByRole('link', { name: /2♣ 之後/ })).toBeNull()
    expect(screen.getByText('今天還可以問 16 題（每天 20 題）')).toBeInTheDocument()
    expect(posted).toEqual([{ question: '1NT 開叫後答叫 2♣ 是什麼意思？', lang: 'zh-TW' }])
  })

  it('says when the handbook does not have the answer', async () => {
    serve({ ...ANSWER, answer: { kind: 'not_found', reason: 'model' }, costUsd: 0.0004 })
    renderAt('/ask')
    await askQuestion('黑木問叫的回答？')
    expect(await screen.findByText('手冊裡找不到這個問題的答案。')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /^出處/ })).toBeNull()
  })

  it('switches the page and the answer to English', async () => {
    const posted = serve(ANSWER)
    renderAt('/ask')
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'English' }))
    expect(screen.getByRole('heading', { name: 'Ask the handbook' })).toBeInTheDocument()
    await user.type(screen.getByRole('textbox', { name: 'Your question' }), 'What does 2♣ mean?')
    await user.click(screen.getByRole('button', { name: 'Ask' }))
    await screen.findByRole('link', { name: /^Source 2/ })
    expect(posted).toEqual([{ question: 'What does 2♣ mean?', lang: 'en' }])
    expect(window.localStorage.getItem('tku-bridgebook:askLang')).toBe('en')
  })

  it('explains a used-up quota and stops asking', async () => {
    serve({ status: 429, body: { error: '你今天的提問次數用完了', code: 'quota_exceeded' } })
    renderAt('/ask')
    await askQuestion('2♣')
    expect(await screen.findByRole('alert')).toHaveTextContent('你今天的提問次數用完了，明天再來。')
    await waitFor(() => expect(screen.getByRole('button', { name: '發問' })).toBeDisabled())
  })

  it('starts with the words from the search box (?q=)', async () => {
    serve(ANSWER)
    renderAt('/ask?q=' + encodeURIComponent('2♣ 答叫'))
    expect(await screen.findByRole('textbox', { name: '你的問題' })).toHaveValue('2♣ 答叫')
  })

  it('tells the reader when the server is not set up', async () => {
    serve(ANSWER, { ...STATUS, configured: false })
    renderAt('/ask')
    expect(await screen.findByText('問手冊還沒有開放（伺服器尚未設定）。')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: '你的問題' })).toBeDisabled()
  })
})
