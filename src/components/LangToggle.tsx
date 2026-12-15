import styled from 'styled-components'
import { lang, LANGS, switchLang, type Lang } from '../lib/i18n.ts'
import { strings } from '../strings.ts'

/** Each language's button names itself in its own language */
const LABELS: Record<Lang, { text: string; name: string }> = {
  en: { text: 'EN', name: 'English' },
  'zh-TW': { text: '中', name: '中文' },
}

/**
 * EN / 中 in the header (2026-12-14): switches the interface language and reloads the page in it
 * (lib/i18n.ts). The handbook's content stays as written.
 */
export function LangToggle() {
  return (
    <Group role="group" aria-label={strings.language}>
      {LANGS.slice()
        .reverse()
        .map((l) => (
          <Choice
            key={l}
            type="button"
            lang={l === 'en' ? 'en' : 'zh-Hant-TW'}
            title={LABELS[l].name}
            aria-pressed={l === lang}
            $on={l === lang}
            onClick={() => l !== lang && switchLang(l)}
          >
            {LABELS[l].text}
          </Choice>
        ))}
    </Group>
  )
}

const Group = styled.div`
  display: inline-flex;
  flex: none;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.shape.control};
  overflow: hidden;
`

const Choice = styled.button<{ $on: boolean }>`
  min-width: 2rem;
  min-height: 2rem;
  padding: 0 ${({ theme }) => theme.space(2)};
  border: 0;
  font: inherit;
  font-size: 0.8125rem;
  font-weight: 600;
  cursor: pointer;
  color: ${({ theme, $on }) => ($on ? theme.colors.onPrimary : theme.colors.text)};
  background: ${({ theme, $on }) => ($on ? theme.colors.primary : 'transparent')};

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.focus};
    outline-offset: -2px;
  }
`
