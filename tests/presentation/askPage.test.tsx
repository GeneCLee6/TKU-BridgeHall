import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import { App } from '../../src/App.tsx'
import type { RagAnswerResponse, RagStatus } from '../../src/lib/rag/types.ts'
import { resetAskSession } from '../../src/state/askSession.ts'
import { READER } from '../setup.ts'

const STATUS: RagStatus = {
  configured: true,
  model: 'claude-haiku-5-5',
  quota: { limit: 10, used: 3, remaining: 7 },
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
  repeat: false,
  model: 'claude-haiku-5-5',
  usage: { inputTokens: 4000, outputTokens: 300, cacheReadTokens: 0, cacheWriteTokens: 0 },
  costUsd: 0.00055,
  quota: { limit: 10, used: 4, remaining: 6 },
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

beforeAll(() => Promise.all([import('../../src/pages/AskPage.tsx'), import('../../src/ask/AskPanel.tsx')]), 60_000)
beforeEach(() => resetAskSession())

async function askQuestion(text: string) {
  const user = userEvent.setup()
  const box = await screen.findByRole('textbox', { name: '你的問題' }, { timeout: 5000 })
  await user.type(box, text)
  await user.click(screen.getByRole('button', { name: '發問' }))
  return user
}

describe('問手冊 (E12)', () => {
  it('shows the quota of 10 a day, asks, and links every citation to its section', async () => {
    const posted = serve(ANSWER)
    renderAt('/ask')
    expect(await screen.findByText('今天還剩 7 題（共 10 題）', {}, { timeout: 5000 })).toBeInTheDocument()
    await askQuestion('1NT 開叫後答叫 2♣ 是什麼意思？')
    const answer = await screen.findByRole('region', { name: '回答' })
    const chip = within(answer).getByRole('link', { name: '出處 2：測試特約甲（虛構） › 佔位答叫表（測試）' })
    expect(chip).toHaveAttribute('href', '/c/fixture-alpha/responses')
    // Only the cited sections are listed
    expect(within(answer).getAllByRole('link', { name: /佔位答叫表/ })).toHaveLength(2)
    expect(within(answer).queryByRole('link', { name: /2♣ 之後/ })).toBeNull()
    expect(screen.getByText('今天還剩 6 題（共 10 題）')).toBeInTheDocument()
    expect(posted).toEqual([{ question: '1NT 開叫後答叫 2♣ 是什麼意思？', lang: 'zh-TW' }])
    // The full page has no floating button of its own
    expect(screen.queryByRole('button', { name: /^開啟問手冊/ })).toBeNull()
  })

  it('says when the handbook does not have the answer', async () => {
    serve({ ...ANSWER, answer: { kind: 'not_found', reason: 'model' }, costUsd: 0.0004 })
    renderAt('/ask')
    await askQuestion('黑木問叫的回答？')
    expect(await screen.findByText('手冊裡找不到這個問題的答案。')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /^出處/ })).toBeNull()
  })

  it('answers again in the interface language after a switch, without using the quota', async () => {
    // Asked in English before the reader switched the interface to Chinese (which reloads the page)
    window.sessionStorage.setItem(
      'tku-bridgebook:ask',
      JSON.stringify({
        turns: [{ id: 't1', question: 'What does 2♣ mean?', answers: { en: { ...ANSWER, answer: { kind: 'not_found', reason: 'model' } } }, failures: {} }],
        open: false,
        draft: '',
      }),
    )
    resetAskSession({ reload: true })
    const posted = serve({ ...ANSWER, repeat: true, quota: STATUS.quota })
    renderAt('/ask')
    expect(await screen.findByRole('link', { name: /^出處 2/ }, { timeout: 5000 })).toBeInTheDocument()
    expect(posted).toEqual([{ question: 'What does 2♣ mean?', lang: 'zh-TW' }])
    expect(screen.getByText('今天問過這一題，換語言重新回答不計次數。')).toBeInTheDocument()
    expect(screen.getByText('今天還剩 7 題（共 10 題）')).toBeInTheDocument()
    // The English answer is not shown in the Chinese interface
    expect(screen.queryByText('手冊裡找不到這個問題的答案。')).toBeNull()
  })

  it('explains a used-up quota and stops asking', async () => {
    serve({ status: 429, body: { error: '你今天的提問次數用完了', code: 'quota_exceeded' } })
    renderAt('/ask')
    await askQuestion('2♣')
    expect(await screen.findByRole('alert')).toHaveTextContent('你今天的提問次數用完了，明天再來。')
    await userEvent.setup().type(screen.getByRole('textbox', { name: '你的問題' }), '3♣')
    await waitFor(() => expect(screen.getByRole('button', { name: '發問' })).toBeDisabled())
  })

  it('starts with the words from the search box (?q=)', async () => {
    serve(ANSWER)
    renderAt('/ask?q=' + encodeURIComponent('2♣ 答叫'))
    expect(await screen.findByRole('textbox', { name: '你的問題' }, { timeout: 5000 })).toHaveValue('2♣ 答叫')
  })

  it('tells the reader when the server is not set up', async () => {
    serve(ANSWER, { ...STATUS, configured: false })
    renderAt('/ask')
    expect(await screen.findByText('問手冊還沒有開放（伺服器尚未設定）。', {}, { timeout: 5000 })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: '你的問題' })).toBeDisabled()
  })
})

describe('問手冊 floating panel', () => {
  it('opens from any page, keeps the conversation, and closes with Esc back to the button', async () => {
    const posted = serve(ANSWER)
    renderAt('/c/fixture-alpha')
    const user = userEvent.setup()
    const open = await screen.findByRole('button', { name: /^開啟問手冊/ }, { timeout: 5000 })
    await user.click(open)
    const dialog = await screen.findByRole('dialog', { name: '問手冊' }, { timeout: 5000 })
    expect(within(dialog).getByText(/^參考目前頁面：/)).toBeInTheDocument()
    const box = within(dialog).getByRole('textbox', { name: '你的問題' })
    await waitFor(() => expect(box).toHaveFocus())
    await user.type(box, '2♣ 是什麼？')
    await user.click(within(dialog).getByRole('button', { name: '發問' }))
    await within(dialog).findByRole('link', { name: /^出處 2/ })
    expect(posted).toEqual([{ question: '2♣ 是什麼？', lang: 'zh-TW', context: 'fixture-alpha' }])

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    await waitFor(() => expect(screen.getByRole('button', { name: /^開啟問手冊/ })).toHaveFocus())

    // Reopened: the question and its answer are still there
    await user.click(screen.getByRole('button', { name: /^開啟問手冊/ }))
    const again = await screen.findByRole('dialog', { name: '問手冊' })
    expect(within(again).getByText('2♣ 是什麼？')).toBeInTheDocument()
    expect(within(again).getByRole('link', { name: /^出處 2/ })).toBeInTheDocument()
  })

  it('keeps Tab inside the panel', async () => {
    serve(ANSWER)
    renderAt('/')
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: /^開啟問手冊/ }, { timeout: 5000 }))
    const dialog = await screen.findByRole('dialog', { name: '問手冊' }, { timeout: 5000 })
    for (let i = 0; i < 8; i++) {
      await user.tab()
      expect(dialog).toContainElement(document.activeElement as HTMLElement)
    }
  })

  it('stays off the pages whose own buttons are at the bottom', async () => {
    serve(ANSWER)
    renderAt('/forum/new')
    await act(() => new Promise((r) => setTimeout(r, 50)))
    expect(screen.queryByRole('button', { name: /^開啟問手冊/ })).toBeNull()
  })
})
