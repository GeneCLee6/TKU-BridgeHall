import type { IncomingMessage, ServerResponse } from 'node:http'
import { handleRag, type RagDeps } from './handler.ts'
import { storeFromEnv, type RagStore } from './store.ts'

/**
 * Node's `req`/`res` around `handleRag`: Vercel's function (api/rag.ts) and the dev server's
 * middleware (vite.config.ts) both use it, so `npm run dev` answers /api/rag as production does.
 */

/** Vercel parses a JSON body onto `req.body`; the dev server does not, so read the stream then */
async function readBody(req: IncomingMessage & { body?: unknown }): Promise<unknown> {
  if (req.body !== undefined) return typeof req.body === 'string' ? safeJson(req.body) : req.body
  if (req.method !== 'POST') return undefined
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    size += (chunk as Buffer).length
    // A question is at most a few hundred characters; anything far bigger is not one
    if (size > 16_384) return null
    chunks.push(chunk as Buffer)
  }
  return safeJson(Buffer.concat(chunks).toString('utf8'))
}

const safeJson = (text: string): unknown => {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

let store: RagStore | undefined

export function ragEndpoint(env: Record<string, string | undefined> = process.env, overrides: Partial<RagDeps> = {}) {
  return async (req: IncomingMessage & { body?: unknown }, res: ServerResponse) => {
    let status = 500
    let body: unknown = { error: '伺服器發生錯誤，請稍後再試。', code: 'upstream_error' }
    try {
      store ??= storeFromEnv(env)
      const result = await handleRag(
        { method: req.method ?? 'GET', headers: req.headers, body: await readBody(req) },
        { env, store, ...overrides },
      )
      status = result.status
      body = result.body
    } catch (error) {
      // Never the raw error in the response: it can carry request details
      console.error('rag: unexpected', (error as Error).name)
    }
    res.statusCode = status
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    // Personal (quota) and costly: never cached by a browser, the service worker or a CDN
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.end(JSON.stringify(body))
  }
}
