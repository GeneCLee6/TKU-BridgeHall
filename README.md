<p align="center">
  <img src="public/logo.svg" alt="TKU BridgeHall" width="392" />
</p>

# TKU BridgeHall

**A bidding-system and conventions handbook plus club community site for a university bridge club, with Claude-powered import of Word and PDF documents into structured content.**

The Tamkang University Bridge Club (TKU) kept its bidding system and conventions in dozens of Word files that were hard to find and often out of date. TKU BridgeHall (淡江橋館) turns them into a searchable, deep-linkable handbook: each convention is a collapsible card with nested sections and bidding tables, in a layout inspired by Swagger UI. Accounts, content and the AI import run on the sister project [TKU BridgeTable](https://github.com/GeneCLee6/TKU-BridgeTable), a Cloudflare Worker.

**Live:** https://tku-bridge-hall.vercel.app (the club's content is for signed-in members only, so visitors see the sign-in page)

<p align="center">
  <img src="tests/browser/__screenshots__/general-convention-desktop-light.png" alt="A convention page: catalogue on the left, collapsible sections with a response table and pending-review notes, page outline on the right" width="800" />
  <br />
  <sub>A convention page (a baseline from the visual regression suite, rendered with a made-up test convention, not club content).</sub>
</p>

## What it does

- **Handbook**: conventions as collapsible cards with nested sections, auctions and response tables; deep links to every section; fuzzy search over names, tags, calls and text (searching `2D` finds `2♦`); A4 print layout for one convention or the whole book. Unclear passages in the source are marked "pending" instead of being guessed.
- **Online editing with review**: members with permission edit in a live-preview editor; changes go through draft, review and publish, with version history, diffs, restore, conflict warnings and an audit log.
- **AI import**: upload a `.doc`, `.docx` or `.pdf`; Claude turns it into the site's structured format (sections, tables, lists, category) as a draft that a person checks in the editor before publishing. Articles for the club library can be imported the same way.
- **System profiles and system cards**: a team or partnership can layer its own agreements over the club's system, compare them, and fill in system cards (WBF, Chinese Taipei federation templates) exported to Word or PDF.
- **Learning and community**: articles and e-books, learning paths, practice quizzes, a glossary, teams and a forum shared with BridgeTable.
- **Installable PWA** that keeps pages a member has opened for offline reading; six reading styles, light and dark. The UI is in Traditional Chinese (the club's language) and English; the handbook content itself stays in Chinese.

## Ask the handbook (RAG)

Members can ask the handbook a question in plain language, from the floating **Ask** button on every signed-in page (a side panel, full screen on phones) or the full page at `/ask`. The answer is written by Claude Haiku from the club's own sections only, and every claim cites the sections it came from, as links that open the section.

- **Retrieval**: BM25 over the same per-section records as the site's search (about 300 sections; the questions hinge on exact calls, point ranges and convention names, which keyword retrieval handles well, so no embeddings or vector store). The top 6 sections go to the model; when the panel is opened on a convention page, that convention's sections are preferred.
- **Grounding**: the model answers in structured output with citation ids; citations that are not among the retrieved sections are dropped, and it says it cannot find the answer when the sections do not contain it.
- **Cost controls** (server-side, in `api/_rag/`, a Vercel function): **10 questions per member per day**, a daily spending cap for the whole club, and a 24-hour answer cache keyed by question, language and page context.
- **Languages**: answers come in the interface language (English or Traditional Chinese). Switching language re-asks the same questions in the new language, from the cache when possible, **without using the member's daily quota again** (the daily spending cap still applies).
- **Evaluation** (`npm run rag-eval`): reports recall@k and MRR for retrieval, citation accuracy, refusal accuracy, uncited claims, and tokens and cost per question, and can compare against a full-context baseline that sends the model every section.

| Eval run (2026-12-16) | Questions | recall@6 | MRR |
| --- | ---: | ---: | ---: |
| Retrieval only, made-up test conventions (`tests/fixtures/rag-eval.json`) | 16 answerable + 4 that should be refused | 1.000 | 0.809 |

These are retrieval numbers on a small draft set written against the made-up fixture conventions, not the club's content, and the owner has not verified the questions yet. The test suite enforces recall@6 = 1 and MRR ≥ 0.75 on that set (`tests/lib/ragRetrieve.test.ts`). Citation accuracy and refusal accuracy need paid model calls (`npm run rag-eval -- --mode both`) and an owner-verified eval set over the real handbook (kept in the private content repository), which is the next milestone (RAG-M3), so no numbers for them are quoted here yet.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript (strict), Vite, styled-components, React Router, Radix Accordion (WAI-ARIA), Fuse.js |
| Documents | `cfb` (legacy `.doc` parsing in the browser), `pdfjs-dist` (PDF reader), `docx` (Word export) |
| Hosting | Static site on Vercel; `/api/*` is rewritten to the TKU BridgeTable Worker (Cloudflare Workers, Durable Objects, R2) |
| AI | Anthropic Claude API with structured outputs: document import (called from the Worker) and Ask the handbook (BM25 retrieval + Claude Haiku, a Vercel function) |
| Quality | Vitest + Testing Library, Playwright with axe, Lighthouse CI, oxlint, GitHub Actions |

## Architecture

```mermaid
flowchart LR
  U["Browser (React SPA, PWA)"] -- "/api/*" --> V["Vercel rewrite"]
  V --> W["TKU BridgeTable Worker: accounts, conventions, versions, reviews"]
  U -- "import upload with a one-time ticket" --> W
  W -- "structured output, streamed back" --> C["Claude API"]
  P["Private content repo (built-in conventions)"] -- "npm run seed-builtin" --> W
  W -- "daily export (GitHub Actions)" --> P
```

- The site ships **no convention text**: built-in conventions are seeded into the Worker from a private repository, and members' edits are stored there as versions layered over the built-in ones. The page loads a manifest and fetches each convention when it is opened.
- `src/lib/api.ts` mirrors the Worker's protocol types; [`ARCHITECTURE.md`](ARCHITECTURE.md) covers the data model, routing, content loading, editor and import (sections 3 and 4).

## Engineering highlights

1. **Recursive content from a non-recursive schema.** Conventions are trees of sections, but Claude's structured outputs cannot describe recursive JSON schemas. The import schema is therefore flat: each section points to its parent with `parentId` and list items carry a `level`, and `src/lib/importResult.ts` rebuilds the tree on the client. A round-trip test flattens every convention and rebuilds it, and the result must be identical.
2. **Keeping two repositories' types in sync.** The handbook depends on types and constants defined in BridgeTable. A GitHub Actions job checks out BridgeTable's `main` and runs type-level and value-level parity checks (`npm run parity`) on every push and also every morning, because the backend can change without a push here.
3. **Club content stays out of a public repository.** The repository is public but the club's material is not. Built-in conventions live in a private repository; tests, docs and screenshots use made-up fixtures; CI checks the real content with a deploy key but only prints file names, test names and counts; and the build fails if any convention text ends up in `dist/`. Live content is exported to the private repository every day as a backup.
4. **Parsing Word files in the browser.** Old `.doc` files are OLE compound documents. The import page reads them with `cfb`, walks the piece table to recover the text, and keeps bold, tables and Symbol-font suit glyphs (♠♥♦♣) before sending text to the Worker. Uploads go straight to the Worker with a one-time ticket, because long documents take minutes and would exceed the Vercel proxy's time limit.
5. **Performance and accessibility as CI gates.** The home page's JavaScript must stay under 150 kB gzip (heavy pages and libraries are lazy-loaded), Lighthouse fails the build below 0.95 for accessibility, Playwright runs axe and keyboard checks and compares screenshots in all six styles in light and dark, and after each production deploy a smoke test confirms the live site serves the exact commit.

## Getting started

Requires Node.js 22.

```bash
npm install
npm run dev        # http://localhost:5174
```

Content, sign-in, editing and import all need the backend: run `npm run dev` in [TKU BridgeTable](https://github.com/GeneCLee6/TKU-BridgeTable) (http://localhost:5173) and this site's `/api` is proxied to it. If the backend runs elsewhere, set `TABLE_URL` (for example `TABLE_URL=http://localhost:5377 npm run dev`). The AI import needs `ANTHROPIC_API_KEY` on the backend.

Maintainer scripts read tokens from a local, git-ignored `.env.seed` (never committed): `BOOK_SEED_TOKEN` for `npm run seed-builtin` and `BOOK_EXPORT_TOKEN` for `npm run export-content`. They also need access to the private content repository; nothing else does.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server, http://localhost:5174 |
| `npm run build` | Type check and production build to `dist/` |
| `npm run preview` | Preview the build, http://localhost:4173 |
| `npm run typecheck` | Type check only |
| `npm run lint` | oxlint |
| `npm test` | All Vitest tests (with made-up fixture conventions) |
| `npm run test:browser` | Playwright: screenshot comparison, axe and keyboard checks |
| `npm run budget` | Performance budget check (run after `npm run build`) |
| `npm run parity` | Type parity with a checkout of TKU BridgeTable |

## Testing and CI

GitHub Actions ([`.github/workflows/`](.github/workflows)):

- **CI** on every push and PR: lint, type check, Vitest, production build, real-content checks (when the deploy key is available), performance budget, Playwright browser tests in Playwright's container, and Lighthouse CI.
- **Table type parity** against TKU BridgeTable on every push and daily.
- **Production smoke test** after each Vercel deployment of `main`: waits until the live site reports the deployed commit, then checks pages, deep links and assets.
- **Content backup**: a daily export of all live content to the private content repository.

Merging to `main` deploys automatically on Vercel; changes that touch the BridgeTable API are merged and deployed there first.

## Project status

Live in production on Vercel; the content is for signed-in club members. Built in October and November 2026: about 130 commits, most merged through pull requests. Some planned work is still open (for example, review workflows for team and partnership system profiles); see [`docs/ROADMAP.md`](docs/ROADMAP.md).

## Documentation

Planning and design documents in `docs/` (and the design documents at the root) are written in Chinese, the working language of the project.

| Document | Contents |
| --- | --- |
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | Folder structure, data model, routing, content loading, editor, import, CI/CD |
| [`DESIGN.md`](DESIGN.md) | Design system: colours, type, components, layout, accessibility |
| [`CONTENT_GUIDE.md`](CONTENT_GUIDE.md) | How club officers add and edit conventions |
| [`docs/PRD/`](docs/PRD/README.md), [`docs/ROADMAP.md`](docs/ROADMAP.md) | Product requirements, epics and roadmap |
| [`RULES.md`](RULES.md), [`CLAUDE.md`](CLAUDE.md) | Engineering conventions and notes for AI coding agents |

## How it's built

Built spec-first with AI coding agents (Claude Code); every change goes through review, tests and CI.

## Notes

The logo is original artwork and does not use any university crest or registered trademark. Convention content is transcribed from the club's own documents and is not included in this repository.
