/**
 * Sinh `katz.prompt.md` trong gói bằng chính prompt đang chạy — không chép tay
 * để bản phát hành cho AI khác không bị lệch với code.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const pkg = path.join(here, '..')
process.env.DSH_HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'katz-gen-'))

const plugin = await import('../index.js')
const { pack } = await import('../lib/export.js')
const { VERSION: PKG_VERSION } = await import('../lib/version.js')

const sections = []
const ctx = {
  logger: { info: () => {}, warn: () => {} },
  systemPrompt: { section: s => { sections.push(s); return () => {} } },
  tools: { register: () => () => {} },
  webServer: { register: () => () => {}, getOrigin: () => 'http://127.0.0.1' },
  commands: { register: () => () => {} },
  get: () => undefined,
  inject: (names, callback) => callback(ctx),
  effect: fn => { const d = fn(); return () => { if (typeof d === 'function') d() } },
}

plugin.apply(ctx, { officialAutoRefresh: false, memoryDir: path.join(process.env.DSH_HOME, 'AI') })

const markdown = sections
  .sort((a, b) => a.order - b.order)
  .map(section => section.text({}))
  .filter(Boolean)
  .join('\n\n---\n\n')

const packed = pack({ markdown, persona: 'Katz', author: 'Love-or-tire', version: PKG_VERSION })
fs.writeFileSync(path.join(pkg, 'katz.prompt.md'), `${packed.text}\n`, 'utf8')
fs.mkdirSync(path.join(pkg, 'docs'), { recursive: true })
fs.writeFileSync(path.join(pkg, 'docs', 'katz.prompt.compact.md'), `${packed.variants.compact.file ? fs.readFileSync(packed.variants.compact.file, 'utf8') : ''}`, 'utf8')

console.log('gen-prompt ok', {
  sections: sections.length,
  chars: packed.chars,
  tokensEstimate: packed.tokensEstimate,
  compactTokens: packed.variants.compact.tokensEstimate,
})
