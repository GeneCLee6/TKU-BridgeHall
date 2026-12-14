import { ragEndpoint } from './_rag/node.ts'

/**
 * /api/rag — 問手冊, questions about the handbook answered by Claude from the handbook's own
 * sections (E12; ARCHITECTURE.md §4.11). A Vercel function on this site: every other /api path is
 * forwarded to TKU BridgeTable's Worker by vercel.json, but a function in api/ is served first.
 * The logic is in api/_rag/ (files under `_` are not endpoints).
 */
export default ragEndpoint()
