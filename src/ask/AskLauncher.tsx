import { MessageCircleQuestion } from 'lucide-react'
import { lazy, Suspense, useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import styled from 'styled-components'
import { Muted } from '../components/ui.tsx'
import { lang } from '../lib/i18n.ts'
import { askActions, useAskSession, type AskContext } from '../state/askSession.ts'
import { useContent } from '../state/ContentContext.tsx'
import { mobile } from '../styles/tokens.ts'
import { launcherStrings as t } from './launcherStrings.ts'

const loadPanel = () => import('./AskPanel.tsx')
const AskPanel = lazy(() => loadPanel().then((m) => ({ default: m.AskPanel })))

/**
 * Pages where the button would sit on the page's own controls (editors and compose boxes, whose
 * save or submit is at the bottom), and /ask itself, which is the same chat as a page.
 */
const HIDDEN = [
  /^\/ask$/,
  /^\/forum\/new$/,
  /^\/new$/,
  /^\/edit\//,
  /^\/library\/new$/,
  /^\/library\/[^/]+\/edit$/,
  /^\/glossary\/edit$/,
  /^\/learn\/[^/]+\/edit$/,
  /^\/profiles\/[^/]+\/edit$/,
  /^\/import$/,
  /^\/review\/[^/]+$/,
  /^\/cards\//,
]

/**
 * 問手冊 on every page for a signed-in member (E12, 2026-12-15): a round button at the bottom
 * right (above the phone's toolbar) that opens the chat panel. The panel's code loads on the first
 * hover, focus or press; until then the button costs only itself. On a convention's page the
 * convention is offered to the chat as the question's context.
 */
export function AskLauncher() {
  const { open, turns } = useAskSession()
  const { pathname } = useLocation()
  const { conventions } = useContent()
  const button = useRef<HTMLButtonElement>(null)
  const hidden = HIDDEN.some((re) => re.test(pathname))
  const wasOpen = useRef(open)

  const slug = /^\/c\/([^/]+)/.exec(pathname)?.[1]
  const meta = slug ? conventions.find((c) => c.slug === slug) : undefined
  const context: AskContext | undefined = meta ? { slug: meta.slug, title: (lang === 'en' && meta.nameEn) || meta.nameZh } : undefined

  // The full /ask page and the editors close the panel
  useEffect(() => {
    if (hidden && open) askActions.setOpen(false)
  }, [hidden, open])
  // Closing gives the focus back to the button
  useEffect(() => {
    if (wasOpen.current && !open) button.current?.focus()
    wasOpen.current = open
  }, [open])

  if (hidden) return null
  return (
    <>
      <Spacer aria-hidden data-print="hide" />
      {!open && (
        <Fab
          ref={button}
          type="button"
          aria-haspopup="dialog"
          aria-label={t.openLong}
          title={t.openLong}
          data-print="hide"
          data-ask-launcher
          onPointerEnter={() => void loadPanel()}
          onFocus={() => void loadPanel()}
          onClick={() => askActions.setOpen(true)}
        >
          <MessageCircleQuestion size={22} aria-hidden />
          <Label>{t.open}</Label>
          {turns.length > 0 && <Dot aria-hidden />}
        </Fab>
      )}
      {open && (
        <Suspense fallback={<Loading role="status">{t.loading}</Loading>}>
          <AskPanel context={context} onClose={() => askActions.setOpen(false)} />
        </Suspense>
      )}
    </>
  )
}

/** Room under the page's last line, so the button never covers it */
const Spacer = styled.div`
  height: 4.5rem;

  @media print {
    display: none;
  }
`

const Label = styled.span``

const Fab = styled.button`
  position: fixed;
  z-index: 50;
  right: ${({ theme }) => theme.space(4)};
  bottom: calc(${({ theme }) => theme.space(4)} + env(safe-area-inset-bottom));
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.space(2)};
  min-height: 48px;
  padding: 0 ${({ theme }) => theme.space(4)} 0 ${({ theme }) => theme.space(3)};
  border: 0;
  border-radius: 999px;
  background: ${({ theme }) => theme.colors.primary};
  color: ${({ theme }) => theme.colors.onPrimary};
  box-shadow: ${({ theme }) => theme.shadows.panel};
  font: inherit;
  font-weight: 600;
  cursor: pointer;

  &:hover {
    filter: brightness(1.08);
  }
  &:focus-visible {
    outline: 3px solid ${({ theme }) => theme.colors.focus};
    outline-offset: 2px;
  }

  ${mobile} {
    right: ${({ theme }) => theme.space(3)};
    width: 52px;
    height: 52px;
    padding: 0;
    justify-content: center;

    ${Label} {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
      white-space: nowrap;
    }

    body[data-toolbar] & {
      bottom: calc(${({ theme }) => theme.layout.toolbarHeight} + ${({ theme }) => theme.space(3)} + env(safe-area-inset-bottom));
    }
  }

  @media print {
    display: none;
  }
`

/** Questions are waiting in the conversation */
const Dot = styled.span`
  position: absolute;
  top: 4px;
  right: 4px;
  width: 10px;
  height: 10px;
  border: 2px solid ${({ theme }) => theme.colors.surface};
  border-radius: 50%;
  background: ${({ theme }) => theme.colors.accent};

`

const Loading = styled(Muted)`
  position: fixed;
  z-index: 71;
  right: ${({ theme }) => theme.space(4)};
  bottom: ${({ theme }) => theme.space(4)};
  margin: 0;
  padding: ${({ theme }) => theme.space(3)} ${({ theme }) => theme.space(4)};
  border-radius: ${({ theme }) => theme.shape.panel};
  background: ${({ theme }) => theme.colors.surface};
  box-shadow: ${({ theme }) => theme.shadows.panel};
`
