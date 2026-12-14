import { Search } from 'lucide-react'
import { lazy, Suspense, useEffect, useId, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import styled from 'styled-components'
import { trackSearch } from '../lib/analytics.ts'
import type { SearchFn } from '../lib/search.ts'
import { conventionPath, sectionPath } from '../lib/sections.ts'
import { strings } from '../strings.ts'
import { KindLevel } from './KindLevel.tsx'
import { RichText } from './Suit.tsx'

// The forum's posts (e11-t18): lazy, with the forum's API
const SearchForum = lazy(() => import('./SearchForum.tsx'))

/** A query the reader has not changed for this long is the one they settled on (e10-t07) */
const SETTLED_MS = 1500

/**
 * Searches convention names, aliases, tags, bids and meanings, and the library's articles; results are deep links.
 * Signed-in members also get the forum's posts, as a 討論 group after them (e11-t18), and a link
 * that asks 問手冊 the same words (E12).
 * `onFocus` lets the page load the content to search while the reader starts typing.
 */
export function SearchBar({ search, onFocus }: { search: SearchFn; onFocus?: () => void }) {
  const [query, setQuery] = useState('')
  const results = useMemo(() => search(query), [search, query])
  // One search box per page; the phone toolbar's 搜尋 focuses it by this id (MobileToolbar)
  const inputId = 'site-search'
  const listId = useId()
  const showResults = query.trim().length > 0

  // Anonymous usage (lib/analytics.ts): the query they stopped at, or picked a result for
  useEffect(() => {
    const timer = setTimeout(() => trackSearch(query), SETTLED_MS)
    return () => clearTimeout(timer)
  }, [query])
  const pick = () => {
    trackSearch(query)
    setQuery('')
  }

  return (
    <Wrap role="search" data-print="hide" onSubmit={(e) => e.preventDefault()}>
      <label htmlFor={inputId} className="visually-hidden">
        {strings.searchLabel}
      </label>
      <Field>
        <Search size={16} aria-hidden />
        <input
          id={inputId}
          type="search"
          value={query}
          placeholder={strings.searchPlaceholder}
          autoComplete="off"
          aria-controls={showResults ? listId : undefined}
          onFocus={onFocus}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Escape' && setQuery('')}
        />
      </Field>
      {showResults && (
        <Results id={listId} aria-live="polite">
          <Count>
            {results.length ? strings.searchResults(results.length) : strings.searchEmpty}
          </Count>
          <ul>
            {results.map((r) => (
              <li key={`${r.slug}/${r.sectionId ?? ''}`}>
                <Link
                  to={r.path ?? (r.sectionId ? sectionPath(r.slug, r.sectionId) : conventionPath(r.slug))}
                  onClick={pick}
                >
                  <RichText text={r.label} />
                </Link>
                <KindLevel kind={r.kind} level={r.level} levelOnly={Boolean(r.path)} $small />
              </li>
            ))}
          </ul>
          <Suspense fallback={null}>
            <SearchForum query={query} onPick={pick} />
          </Suspense>
          {/* Words that are a question rather than a keyword: ask the handbook (E12) */}
          <Ask to={`/ask?q=${encodeURIComponent(query.trim())}`} onClick={pick}>
            {strings.askHandbook(query.trim())}
          </Ask>
        </Results>
      )}
    </Wrap>
  )
}

const Wrap = styled.form`
  position: relative;
  flex: 1;
  min-width: 0;
  max-width: 440px;
  /* The account goes to the header's right end, as on pages without search (AppHeader's Spacer) */
  margin-right: auto;
`

const Field = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space(2)};
  height: 40px;
  padding: 0 ${({ theme }) => theme.space(3)};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.shape.tag};
  background: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.textMuted};

  &:focus-within {
    border-color: ${({ theme }) => theme.colors.focus};
  }

  input {
    flex: 1;
    min-width: 0;
    border: none;
    outline: none;
    background: transparent;
    color: ${({ theme }) => theme.colors.text};
    font: inherit;
    font-size: 0.9375rem;
    text-overflow: ellipsis;
  }
  input::placeholder {
    text-overflow: ellipsis;
  }
`

const Ask = styled(Link)`
  display: block;
  margin-top: ${({ theme }) => theme.space(2)};
  padding: ${({ theme }) => theme.space(2)};
  border-top: 1px solid ${({ theme }) => theme.colors.border};
  color: ${({ theme }) => theme.colors.primary};
  font-size: 0.875rem;
  overflow-wrap: anywhere;
`

const Results = styled.div`
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  z-index: 30;
  max-height: 60vh;
  overflow-y: auto;
  padding: ${({ theme }) => theme.space(2)};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.shape.popover};
  background: ${({ theme }) => theme.colors.surface};
  box-shadow: ${({ theme }) => theme.shadows.panel};

  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: flex;
    align-items: center;
    gap: ${({ theme }) => theme.space(2)};
    padding-right: ${({ theme }) => theme.space(2)};
  }
  a {
    flex: 1;
    min-width: 0;
    display: block;
    padding: ${({ theme }) => theme.space(2)};
    border-radius: ${({ theme }) => theme.shape.control};
    color: ${({ theme }) => theme.colors.text};
    text-decoration: none;
    font-size: 0.9375rem;
    line-height: 1.5;
  }
  a:hover,
  a:focus-visible {
    background: ${({ theme }) => theme.colors.primarySoft};
  }
`

const Count = styled.p`
  margin: 0 ${({ theme }) => theme.space(2)} ${({ theme }) => theme.space(1)};
  font-size: 0.8125rem;
  color: ${({ theme }) => theme.colors.textMuted};
`
