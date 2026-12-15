/// <reference types="vitest/config" />
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// Stamps the deployed commit into index.html so the post-deploy smoke test can confirm
// production is serving the commit it was triggered for. Vercel provides VERCEL_GIT_COMMIT_SHA.
const appVersion = (): Plugin => ({
  name: 'app-version',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: { name: 'app-version', content: process.env.VERCEL_GIT_COMMIT_SHA ?? 'local' },
      injectTo: 'head',
    },
  ],
})

// public/sw.js is copied as it is; stamping a hash of the build into it makes every build a new
// service worker, which is what lets an open page notice a new version (src/lib/pwa.ts).
const stampServiceWorker = (): Plugin => {
  let outDir = 'dist'
  return {
    name: 'stamp-service-worker',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir
    },
    closeBundle() {
      const read = (file: string) => readFileSync(join(outDir, file), 'utf8')
      const hash = createHash('sha256').update(read('index.html')).digest('hex').slice(0, 12)
      const sw = join(outDir, 'sw.js')
      writeFileSync(sw, read('sw.js').replace('__BUILD__', hash))
    },
  }
}

// Accounts and online content live in TKU BridgeTable's Worker. In production vercel.json
// forwards /api there; in development this proxy does the same, to a local BridgeTable
// (`npm run dev` in TKU-BridgeTable) unless TABLE_URL points elsewhere.
const tableUrl = process.env.TABLE_URL ?? 'http://localhost:5173'

// 問手冊 (E12): /api/rag is this site's own Vercel function (api/rag.ts), not the Worker's. In
// development the same handler answers it here, before the /api proxy; it asks the Worker at
// TABLE_URL who is signed in and for the handbook, and needs ANTHROPIC_API_KEY in the environment.
const ragApi = (): Plugin => ({
  name: 'rag-api',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/api/rag', (req, res, next) => {
      import('./api/_rag/node.ts')
        .then(({ ragEndpoint }) => ragEndpoint({ ...process.env, TABLE_URL: process.env.TABLE_URL ?? tableUrl })(req, res))
        .catch(next)
    })
  },
})

// The club's built-in conventions are in the private repository GeneCLee6/TKU-BridgeHall-content,
// checked out (gitignored) into src/content-private/ by those who have access (CONTENT_GUIDE.md §0).
// The tests in tests/ use made-up conventions (tests/fixtures); with the checkout, the project
// `content` also runs the private repository's own tests on the real ones. The site never imports it.
const PRIVATE_CONTENT = 'src/content-private'
const hasPrivateContent = existsSync(join(PRIVATE_CONTENT, 'index.ts'))

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), appVersion(), stampServiceWorker(), ragApi()],
  // dist/.vite/manifest.json maps chunks to source modules for scripts/check-budget.mjs
  build: {
    manifest: true,
    // Everything the first page loads goes in one chunk. Left to itself the bundler cuts it into a
    // dozen pieces by which lazy page shares which module, and each piece costs its own request and
    // compresses worse; the home page has a JS budget (scripts/check-budget.mjs).
    rolldownOptions: {
      output: { codeSplitting: { groups: [{ name: 'app', tags: ['$initial'] }] } },
    },
  },
  server: {
    // 5173 is TKU BridgeTable's dev server
    port: 5174,
    proxy: { '/api': { target: tableUrl, changeOrigin: true } },
  },
  preview: { proxy: { '/api': { target: tableUrl, changeOrigin: true } } },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/lang.ts', './tests/setup.ts'],
    // 'Expand all' renders every convention at once, which is slow in jsdom as the handbook grows
    testTimeout: 15_000,
    projects: [
      { extends: true, test: { name: 'public', include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'] } },
      ...(hasPrivateContent
        ? [
            {
              extends: true,
              test: {
                name: 'content',
                include: [`${PRIVATE_CONTENT}/tests/**/*.test.ts`, `${PRIVATE_CONTENT}/tests/**/*.test.tsx`],
                env: { BOOK_CONTENT: 'private' },
              },
            },
          ]
        : []),
    ],
  },
})
