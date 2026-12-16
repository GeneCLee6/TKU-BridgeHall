import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import styled from 'styled-components'
import { AskChat } from '../ask/AskChat.tsx'
import { Muted, PageTitle } from '../components/ui.tsx'
import { askActions } from '../state/askSession.ts'
import { askStrings as t } from './askStrings.ts'
import { Frame } from './Frame.tsx'

/**
 * 問手冊 (E12, /ask): the same conversation as the floating panel (ask/AskChat.tsx), as a page of
 * its own, for deep links and sharing. A member asks a question in a sentence; the server
 * (api/rag.ts) finds the most relevant sections of the handbook, Claude answers from those only, in
 * the interface language, and every sentence carries citation chips that open the section. The
 * search box links here with its words (`?q=`).
 */
export function AskPage() {
  const [params] = useSearchParams()
  const q = params.get('q')
  // From the search box's 「問手冊」 link (SearchBar): the words typed there
  useEffect(() => {
    if (q) askActions.setDraft(q.slice(0, 300))
  }, [q])

  return (
    <Frame title={t.title}>
      <Page>
        <PageTitle>{t.title}</PageTitle>
        <Muted>{t.intro}</Muted>
        <AskChat footer={<Muted>{t.disclaimer}</Muted>} />
      </Page>
    </Frame>
  )
}

const Page = styled.div`
  display: grid;
  max-width: 48rem;
  gap: ${({ theme }) => theme.space(4)};

  > p {
    margin: 0;
  }
`
