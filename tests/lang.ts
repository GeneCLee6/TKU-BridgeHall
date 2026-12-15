/**
 * The interface language is fixed when lib/i18n.ts first loads (2026-12-14). jsdom's browser
 * language is en-US, so the component tests, written against the Chinese interface, start with
 * Chinese saved as the reader's choice; tests/lib/i18n.test.ts checks the detection itself.
 */
try {
  window.localStorage.setItem('tku-bridgebook:lang', 'zh-TW')
} catch {
  // Tests in the node environment have no window: i18n.ts then uses Chinese anyway
}
await import('../src/lib/i18n.ts')
