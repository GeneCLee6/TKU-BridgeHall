import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import styled from 'styled-components'
import { RichText } from '../components/Suit.tsx'
import { Button, ErrorText, Muted, Notice, PageTitle, Panel, PanelTitle, Row, TextArea } from '../components/ui.tsx'
import { api, ApiError } from '../lib/api.ts'
import { ASK_LANGS, isAskLang, type AskLang, type RagAnswerResponse, type RagErrorCode, type RagStatus } from '../lib/rag/types.ts'
import { lang as siteLang } from '../lib/i18n.ts'
import { askStrings, type AskCopy } from './askStrings.ts'
import { Frame } from './Frame.tsx'

/** The reader's choice of answer language, on this device */
const LANG_KEY = 'tku-bridgebook:askLang'

/** The answer language picked on this page before, else the site's interface language (lib/i18n.ts) */
function storedLang(): AskLang {
  try {
    const value = window.localStorage.getItem(LANG_KEY)
    return isAskLang(value) ? value : siteLang
  } catch {
    return siteLang
  }
}

const errorText = (t: AskCopy, error: unknown) =>
  (error instanceof ApiError && t.errors[error.code as RagErrorCode]) || (error instanceof ApiError ? error.message : t.errors.other)

/**
 * 問手冊 (E12, /ask): a member asks a question in a sentence; the server (api/rag.ts) finds the
 * most relevant sections of the handbook, Claude answers from those only, and every sentence of the
 * answer carries citation chips that open the section (/c/:slug/:sectionId). When the handbook does
 * not answer it, the page says so rather than guessing. How many questions are left today is shown
 * before and after asking. The search box links here with its words (`?q=`).
 */
export function AskPage() {
  const [lang, setLang] = useState<AskLang>(storedLang)
  const t = askStrings[lang]
  // undefined while loading, null when it could not be fetched
  const [status, setStatus] = useState<RagStatus | null>()
  // From the search box's 「問手冊」 link (SearchBar): the words typed there
  const [params] = useSearchParams()
  const [question, setQuestion] = useState(() => (params.get('q') ?? '').slice(0, 300))
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<RagAnswerResponse>()
  const [error, setError] = useState('')

  useEffect(() => {
    api.rag.status().then(setStatus, () => setStatus(null))
  }, [])

  const chooseLang = (next: AskLang) => {
    setLang(next)
    try {
      window.localStorage.setItem(LANG_KEY, next)
    } catch {
      // Not kept on this device; the choice still applies now
    }
  }

  const max = status?.maxQuestionLength ?? 300
  const closed = status?.configured === false
  const used = status ? status.quota.remaining <= 0 || status.budgetSpent : false

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const text = question.trim()
    if (!text || busy) return
    setBusy(true)
    setError('')
    setResult(undefined)
    api.rag
      .ask(text, lang)
      .then((response) => {
        setResult(response)
        setStatus((s) => s && { ...s, quota: response.quota })
      })
      .catch((e: unknown) => {
        setError(errorText(t, e))
        if (e instanceof ApiError && e.code === 'quota_exceeded')
          setStatus((s) => s && { ...s, quota: { ...s.quota, remaining: 0 } })
        if (e instanceof ApiError && e.code === 'budget_spent') setStatus((s) => s && { ...s, budgetSpent: true })
      })
      .finally(() => setBusy(false))
  }

  return (
    <Frame title={t.title}>
      <Page lang={lang}>
        <PageTitle>{t.title}</PageTitle>
        <Muted>{t.intro}</Muted>
        <Row role="group" aria-label={t.language}>
          <Muted as="span">{t.language}</Muted>
          {ASK_LANGS.map((l) => (
            <Button key={l} type="button" $small $variant={l === lang ? 'primary' : 'ghost'} aria-pressed={l === lang} onClick={() => chooseLang(l)}>
              {t.languageNames[l]}
            </Button>
          ))}
        </Row>
        {closed && <Notice role="status">{t.errors.not_configured}</Notice>}
        <Panel as="form" onSubmit={submit} aria-label={t.title}>
          <Field>
            <span>{t.question}</span>
            <TextArea
              value={question}
              maxLength={max}
              rows={3}
              placeholder={t.placeholder}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => {
                // Enter asks, Shift+Enter is a new line (and nothing happens while composing Chinese)
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) submit(e)
              }}
              disabled={closed}
            />
          </Field>
          <Row>
            <Button type="submit" $variant="primary" disabled={busy || closed || used || !question.trim()}>
              {busy ? t.asking : t.ask}
            </Button>
            <Muted as="span">{t.length(question.length, max)}</Muted>
            {status && !closed && <Muted as="span" data-testid="quota">{t.remaining(status.quota.remaining, status.quota.limit)}</Muted>}
          </Row>
          {status?.budgetSpent && <Muted>{t.errors.budget_spent}</Muted>}
        </Panel>
        <section aria-live="polite" aria-busy={busy}>
          {busy && <Muted role="status">{t.asking}</Muted>}
          {error && <ErrorText role="alert">{error}</ErrorText>}
          {result && <Answer result={result} t={t} />}
        </section>
        <Muted>{t.disclaimer}</Muted>
      </Page>
    </Frame>
  )
}

function Answer({ result, t }: { result: RagAnswerResponse; t: AskCopy }) {
  const { answer, sources } = result
  const byN = new Map(sources.map((s) => [s.n, s]))
  if (answer.kind === 'not_found')
    return (
      <Panel aria-label={t.answer}>
        <Notice>{t.notFound[answer.reason]}</Notice>
        <Muted>{t.notFoundHint}</Muted>
        {result.cached && <Muted>{t.cached}</Muted>}
      </Panel>
    )
  return (
    <Panel aria-labelledby="ask-answer">
      <PanelTitle id="ask-answer">{t.answer}</PanelTitle>
      <AnswerText>
        {answer.segments.map((segment, i) => {
          if (segment.kind === 'text') return <RichText key={i} text={segment.text} />
          const source = byN.get(segment.n)
          return source ? (
            <Chip key={i} to={source.path} aria-label={t.cite(source.n, source.label)} title={source.label}>
              {source.n}
            </Chip>
          ) : null
        })}
      </AnswerText>
      <PanelTitle as="h3">{t.sources}</PanelTitle>
      <Sources>
        {sources
          .filter((s) => answer.cited.includes(s.n))
          .map((s) => (
            <li key={s.n}>
              <Badge aria-hidden>{s.n}</Badge> <Link to={s.path}>{s.label}</Link>
            </li>
          ))}
      </Sources>
      {result.cached ? <Muted>{t.cached}</Muted> : result.costUsd > 0 && <Muted>{t.cost(result.costUsd)}</Muted>}
    </Panel>
  )
}

const Page = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space(4)};
`

const Field = styled.label`
  display: grid;
  gap: ${({ theme }) => theme.space(2)};
  margin-bottom: ${({ theme }) => theme.space(3)};
  font-weight: 600;
`

const AnswerText = styled.p`
  margin: 0 0 ${({ theme }) => theme.space(4)};
  line-height: 1.9;
  white-space: pre-wrap;
`

const Chip = styled(Link)`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.5rem;
  margin: 0 2px;
  padding: 0 ${({ theme }) => theme.space(1)};
  border: 1px solid ${({ theme }) => theme.colors.primary};
  border-radius: ${({ theme }) => theme.shape.tag};
  background: ${({ theme }) => theme.colors.primarySoft};
  color: ${({ theme }) => theme.colors.primary};
  font-size: 0.8125rem;
  font-weight: 600;
  line-height: 1.4;
  text-decoration: none;
  vertical-align: 0.1em;

  &:hover {
    text-decoration: underline;
  }
`

const Badge = styled.span`
  display: inline-block;
  min-width: 1.5rem;
  text-align: center;
  border-radius: ${({ theme }) => theme.shape.tag};
  background: ${({ theme }) => theme.colors.primarySoft};
  color: ${({ theme }) => theme.colors.primary};
  font-size: 0.8125rem;
  font-weight: 600;
`

const Sources = styled.ol`
  margin: 0 0 ${({ theme }) => theme.space(3)};
  padding: 0;
  list-style: none;
  display: grid;
  gap: ${({ theme }) => theme.space(2)};
`
