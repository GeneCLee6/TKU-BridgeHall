// Copies the English text of TKU BridgeTable's error messages (shared/messages.ts) into
// src/lib/tableMessages.ts, so the English interface shows the Worker's errors in English: the
// Worker answers `{ error, code, params }` with `error` in Chinese, and the browser is meant to word
// `code` itself (2026-12-15). Run after the table adds or changes messages:
//
//   npm run sync-table-messages            # TABLE_DIR, else ../TKU-BridgeTable
//
// tests/lib/tableParity.test.ts (npm run parity) fails when the copy is out of date.
import { existsSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const tableDir = process.env.TABLE_DIR ? resolve(process.env.TABLE_DIR) : resolve(root, '..', 'TKU-BridgeTable')
const source = join(tableDir, 'shared', 'messages.ts')
if (!existsSync(source)) {
  console.error(`No ${source}: set TABLE_DIR to a TKU-BridgeTable checkout`)
  process.exit(1)
}
const { MESSAGES } = (await import(pathToFileURL(source).href)) as { MESSAGES: Record<string, { en: string }> }
const lines = Object.entries(MESSAGES)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([code, t]) => `  ${/^\w+$/.test(code) ? code : JSON.stringify(code)}: ${JSON.stringify(t.en)},`)

writeFileSync(
  join(root, 'src', 'lib', 'tableMessages.ts'),
  `/**
 * TKU BridgeTable's error messages in English, by code (its shared/messages.ts), for the English
 * interface: the Worker sends \`{ error, code, params }\` with \`error\` in Chinese (lib/api.ts).
 * Made by \`npm run sync-table-messages\`; do not edit by hand. Loaded only in English (lazy).
 */
export const TABLE_MESSAGES_EN: Record<string, string> = {
${lines.join('\n')}
}
`,
)
console.log(`src/lib/tableMessages.ts: ${lines.length} messages`)
