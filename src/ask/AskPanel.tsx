import { Maximize2, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import styled from 'styled-components'
import { IconButton } from '../components/CopyLinkButton.tsx'
import { Muted } from '../components/ui.tsx'
import { useMediaQuery } from '../lib/useMediaQuery.ts'
import { askStrings as t } from '../pages/askStrings.ts'
import type { AskContext } from '../state/askSession.ts'
import { mobile, mobileQuery } from '../styles/tokens.ts'
import { AskChat } from './AskChat.tsx'

const FOCUSABLE = 'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * The floating 問手冊 panel (E12, 2026-12-15), lazy: a dialog at the window's bottom right on a
 * computer, a full-screen sheet on a phone. Esc or 關閉 closes it and the focus goes back to the
 * button (AskLauncher); Tab stays inside. A citation opens its section in the page underneath; on a
 * phone the sheet closes so the section shows, and the conversation is still there next time.
 */
export function AskPanel({ context, onClose }: { context?: AskContext; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  const phone = useMediaQuery(mobileQuery)

  // Esc and Tab are watched on the whole document: a button that turns disabled while asking drops
  // the focus to <body>, and the panel must still close, and Tab must come back inside
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        close.current()
        return
      }
      if (event.key !== 'Tab' || !box.current) return
      const items = [...box.current.querySelectorAll<HTMLElement>(FOCUSABLE)]
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      const inside = box.current.contains(document.activeElement)
      if (!inside || (event.shiftKey && document.activeElement === first)) {
        event.preventDefault()
        ;(event.shiftKey ? last : first).focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <>
      <Scrim aria-hidden onClick={onClose} data-print="hide" />
      <Sheet ref={box} role="dialog" aria-modal="true" aria-labelledby="ask-panel-title" data-print="hide">
        <Head>
          <h2 id="ask-panel-title">{t.title}</h2>
          <IconButton as={Link} to="/ask" aria-label={t.openPage} title={t.openPage} onClick={onClose}>
            <Maximize2 size={16} aria-hidden />
          </IconButton>
          <IconButton type="button" onClick={onClose} aria-label={t.close} title={t.close}>
            <X size={18} aria-hidden />
          </IconButton>
        </Head>
        <AskChat
          $compact
          autoFocus
          context={context}
          onCite={phone ? onClose : undefined}
          footer={<Small>{t.disclaimer}</Small>}
        />
      </Sheet>
    </>
  )
}

const Scrim = styled.div`
  position: fixed;
  inset: 0;
  z-index: 70;
  background: ${({ theme }) => theme.colors.overlay};
`

const Sheet = styled.div`
  position: fixed;
  z-index: 71;
  right: ${({ theme }) => theme.space(4)};
  bottom: ${({ theme }) => theme.space(4)};
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  gap: ${({ theme }) => theme.space(3)};
  width: min(26rem, calc(100vw - ${({ theme }) => theme.space(8)}));
  height: min(42rem, calc(100dvh - ${({ theme }) => theme.space(8)}));
  padding: ${({ theme }) => theme.space(3)} ${({ theme }) => theme.space(4)} ${({ theme }) => theme.space(4)};
  border: ${({ theme }) => theme.borders.panel} ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.shape.panel};
  background: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.text};
  box-shadow: ${({ theme }) => theme.shadows.panel};

  ${mobile} {
    inset: 0;
    width: auto;
    height: auto;
    padding-bottom: calc(${({ theme }) => theme.space(4)} + env(safe-area-inset-bottom));
    border: 0;
    border-radius: 0;
  }
`

const Head = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space(1)};
  padding-bottom: ${({ theme }) => theme.space(2)};
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};

  h2 {
    flex: 1;
    margin: 0;
    font-family: ${({ theme }) => theme.fonts.heading};
    font-size: 1.0625rem;
  }
`

const Small = styled(Muted)`
  margin: 0;
  font-size: 0.8125rem;
`
