import { useLocation } from 'react-router-dom'
import styled from 'styled-components'
import { htmlLang, lang, LANG_PARAM, type Lang } from '../lib/i18n.ts'
import { strings } from '../strings.ts'

/** Shown first to last; each names itself in its own language */
const CHOICES: { lang: Lang; text: string; name: string }[] = [
  { lang: 'en', text: 'EN', name: 'English' },
  { lang: 'zh-TW', text: '中', name: '中文' },
]

/**
 * EN / 中 in the header (2026-12-14): links to the same page with ?lang=, which lib/i18n.ts reads
 * on load and saves as the reader's choice. Plain links, so the page loads again in the other
 * language (the language is fixed for a page load) and it works before the scripts do.
 */
export function LangToggle() {
  const { pathname, search, hash } = useLocation()
  const href = (l: Lang) => {
    const params = new URLSearchParams(search)
    params.set(LANG_PARAM, l)
    return `${pathname}?${params}${hash}`
  }
  return (
    <Group aria-label={strings.language}>
      {CHOICES.map((c) => (
        <Choice
          key={c.lang}
          href={href(c.lang)}
          hrefLang={htmlLang(c.lang)}
          lang={htmlLang(c.lang)}
          title={c.name}
          aria-current={c.lang === lang ? 'true' : undefined}
          $on={c.lang === lang}
        >
          {c.text}
        </Choice>
      ))}
    </Group>
  )
}

const Group = styled.nav`
  display: inline-flex;
  flex: none;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.shape.control};
  overflow: hidden;
`

const Choice = styled.a<{ $on: boolean }>`
  display: inline-grid;
  place-items: center;
  min-width: 2rem;
  min-height: 2rem;
  padding: 0 ${({ theme }) => theme.space(2)};
  font-size: 0.8125rem;
  font-weight: 600;
  text-decoration: none;
  color: ${({ theme, $on }) => ($on ? theme.colors.onPrimary : theme.colors.text)};
  background: ${({ theme, $on }) => ($on ? theme.colors.primary : 'transparent')};

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.focus};
    outline-offset: -2px;
  }
`
