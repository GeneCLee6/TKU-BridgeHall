import { useEffect, useRef, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import styled, { css } from 'styled-components'
import { RichText } from '../components/Suit.tsx'
import { Button, ErrorText, Muted, Notice, TextArea } from '../components/ui.tsx'
import type { RagAnswerResponse } from '../lib/rag/types.ts'
import { askStrings as t } from '../pages/askStrings.ts'
import {
  askActions,
  askLang,
  loadAskStatus,
  resumeAskSession,
  useAskSession,
  type AskContext,
  type AskTurn,
} from '../state/askSession.ts'

/**
 * 問手冊's conversation (E12, 2026-12-15), shared by the floating panel (AskPanel) and the /ask
 * page: the questions asked in this tab with their answers in the interface language, citation
 * chips that open the section (the page underneath, when in the panel), and the question box with
 * how many questions are left today. State lives in state/askSession.ts, so the conversation stays
 * while the reader moves between pages and survives the reload of a language switch.
 */
export function AskChat({
  context,
  onCite,
  autoFocus,
  footer,
  $compact,
}: {
  /** The convention open on the page underneath, offered as the question's context */
  context?: AskContext
  /** A citation was followed (the phone's full-screen panel closes to show the section) */
  onCite?: () => void
  autoFocus?: boolean
  /** Shown under the box (the page's disclaimer) */
  footer?: ReactNode
  /** The panel's tighter spacing */
  $compact?: boolean
}) {
  const { turns, status, draft } = useAskSession()
  const box = useRef<HTMLTextAreaElement>(null)
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => {
    void loadAskStatus()
    void resumeAskSession()
  }, [])
  useEffect(() => {
    if (autoFocus) box.current?.focus()
  }, [autoFocus])
  // The newest question and its answer stay in view
  const last = turns.at(-1)
  const lastKey = last ? `${last.id}:${last.pending ?? ''}:${Object.keys(last.answers).length}` : ''
  useEffect(() => {
    if (lastKey) end.current?.scrollIntoView?.({ block: 'nearest' })
  }, [lastKey])

  const max = status?.maxQuestionLength ?? 300
  const closed = status?.configured === false
  const usedUp = status ? status.quota.remaining <= 0 || status.budgetSpent : false
  const busy = turns.some((turn) => turn.pending)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!draft.trim() || busy || closed || usedUp) return
    askActions.ask(draft, context)
    // The button turns disabled while asking: keep the focus in the box
    box.current?.focus()
  }

  return (
    <Chat $compact={$compact}>
      <Turns aria-label={t.conversation} aria-live="polite" aria-busy={busy}>
        {closed && <Notice role="status">{t.errors.not_configured}</Notice>}
        {turns.length === 0 && !closed && <Muted>{t.empty}</Muted>}
        {turns.map((turn) => (
          <Turn key={turn.id} turn={turn} onCite={onCite} />
        ))}
        <div ref={end} />
      </Turns>
      <Form onSubmit={submit} aria-label={t.title}>
        <label htmlFor="ask-question" className="visually-hidden">
          {t.question}
        </label>
        <TextArea
          id="ask-question"
          ref={box}
          value={draft}
          maxLength={max}
          rows={$compact ? 2 : 3}
          placeholder={t.placeholder}
          onChange={(e) => askActions.setDraft(e.target.value)}
          onKeyDown={(e) => {
            // Enter asks, Shift+Enter is a new line (and nothing happens while composing Chinese)
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) submit(e)
          }}
          disabled={closed}
        />
        {context && <Muted as="span">{t.context(context.title)}</Muted>}
        <Actions>
          <Button type="submit" $variant="primary" disabled={busy || closed || usedUp || !draft.trim()}>
            {busy ? t.asking : t.ask}
          </Button>
          <Muted as="span">{t.length(draft.length, max)}</Muted>
          {status && !closed && (
            <Quota as="span" data-testid="quota">
              {t.remaining(status.quota.remaining, status.quota.limit)}
            </Quota>
          )}
        </Actions>
        {status?.budgetSpent && <Muted>{t.errors.budget_spent}</Muted>}
        {turns.length > 0 && !busy && (
          <Button type="button" $small $variant="ghost" onClick={askActions.clear}>
            {t.clear}
          </Button>
        )}
        {footer}
      </Form>
    </Chat>
  )
}

function Turn({ turn, onCite }: { turn: AskTurn; onCite?: () => void }) {
  const result = turn.answers[askLang]
  const failure = turn.failures[askLang]
  const translating = turn.pending === askLang && Object.keys(turn.answers).length > 0
  return (
    <TurnItem>
      <Question>
        <span className="visually-hidden">{t.question}</span>
        {turn.question}
        {turn.context && <Muted as="span">{t.contextAsked(turn.context.title)}</Muted>}
      </Question>
      {turn.pending === askLang && <Muted role="status">{translating ? t.translating : t.asking}</Muted>}
      {failure && (
        <div>
          <ErrorText role="alert">{t.errors[failure] ?? t.errors.other}</ErrorText>
          {failure !== 'quota_exceeded' && failure !== 'budget_spent' && failure !== 'not_configured' && (
            <Button type="button" $small onClick={() => askActions.retry(turn.id)}>
              {t.retry}
            </Button>
          )}
        </div>
      )}
      {result && <Answer result={result} id={turn.id} onCite={onCite} />}
    </TurnItem>
  )
}

function Answer({ result, id, onCite }: { result: RagAnswerResponse; id: string; onCite?: () => void }) {
  const { answer, sources } = result
  const byN = new Map(sources.map((s) => [s.n, s]))
  const note = result.cached ? t.cached : result.repeat ? t.repeat : result.costUsd > 0 ? t.cost(result.costUsd) : ''
  if (answer.kind === 'not_found')
    return (
      <Reply aria-label={t.answer}>
        <Notice>{t.notFound[answer.reason]}</Notice>
        <Muted>{t.notFoundHint}</Muted>
        {note && <Note>{note}</Note>}
      </Reply>
    )
  const headingId = `ask-answer-${id}`
  return (
    <Reply aria-labelledby={headingId}>
      <h3 id={headingId} className="visually-hidden">
        {t.answer}
      </h3>
      <AnswerText>
        {answer.segments.map((segment, i) => {
          if (segment.kind === 'text') return <RichText key={i} text={segment.text} />
          const source = byN.get(segment.n)
          return source ? (
            <Chip key={i} to={source.path} aria-label={t.cite(source.n, source.label)} title={source.label} onClick={onCite}>
              {source.n}
            </Chip>
          ) : null
        })}
      </AnswerText>
      <SourcesTitle>{t.sources}</SourcesTitle>
      <Sources>
        {sources
          .filter((s) => answer.cited.includes(s.n))
          .map((s) => (
            <li key={s.n}>
              <Badge aria-hidden>{s.n}</Badge>
              <Link to={s.path} onClick={onCite}>
                {s.label}
              </Link>
            </li>
          ))}
      </Sources>
      {note && <Note>{note}</Note>}
    </Reply>
  )
}

const Turns = styled.section`
  display: grid;
  align-content: start;
  gap: ${({ theme }) => theme.space(4)};
  min-height: 0;
  /* .visually-hidden inside a scrolling box needs a positioned ancestor (CLAUDE.md) */
  position: relative;
`

const Chat = styled.div<{ $compact?: boolean }>`
  display: grid;
  grid-template-rows: minmax(0, 1fr) auto;
  gap: ${({ theme }) => theme.space(4)};
  min-height: 0;
  ${({ $compact }) =>
    $compact &&
    css`
      height: 100%;
      gap: ${({ theme }) => theme.space(3)};

      ${Turns} {
        overflow-y: auto;
        overscroll-behavior: contain;
        padding-right: ${({ theme }) => theme.space(1)};
      }
    `}
`

const TurnItem = styled.article`
  display: grid;
  gap: ${({ theme }) => theme.space(2)};
`

const Question = styled.p`
  justify-self: end;
  display: grid;
  gap: ${({ theme }) => theme.space(1)};
  max-width: 90%;
  margin: 0;
  padding: ${({ theme }) => theme.space(2)} ${({ theme }) => theme.space(3)};
  border-radius: ${({ theme }) => theme.shape.panel};
  background: ${({ theme }) => theme.colors.primarySoft};
  overflow-wrap: anywhere;
  white-space: pre-wrap;

  ${Muted} {
    margin: 0;
    font-size: 0.8125rem;
  }
`

const Reply = styled.section`
  padding: ${({ theme }) => theme.space(3)} ${({ theme }) => theme.space(4)};
  border: ${({ theme }) => theme.borders.panel} ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.shape.panel};
  background: ${({ theme }) => theme.colors.surface};

  ${Notice} {
    margin-top: 0;
  }
`

const Form = styled.form`
  display: grid;
  gap: ${({ theme }) => theme.space(2)};
  justify-items: start;

  textarea {
    width: 100%;
  }
`

const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: ${({ theme }) => theme.space(2)} ${({ theme }) => theme.space(3)};
  width: 100%;
`

const Quota = styled(Muted)`
  margin-left: auto;
  font-weight: 600;
`

const AnswerText = styled.p`
  margin: 0 0 ${({ theme }) => theme.space(3)};
  line-height: 1.9;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
`

const Note = styled(Muted)`
  margin: ${({ theme }) => theme.space(2)} 0 0;
  font-size: 0.8125rem;
`

const SourcesTitle = styled.h4`
  margin: 0 0 ${({ theme }) => theme.space(2)};
  font-size: 0.9375rem;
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
  flex: none;
  min-width: 1.5rem;
  text-align: center;
  border-radius: ${({ theme }) => theme.shape.tag};
  background: ${({ theme }) => theme.colors.primarySoft};
  color: ${({ theme }) => theme.colors.primary};
  font-size: 0.8125rem;
  font-weight: 600;
`

const Sources = styled.ol`
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: ${({ theme }) => theme.space(2)};

  li {
    display: flex;
    align-items: baseline;
    gap: ${({ theme }) => theme.space(2)};
  }
`
