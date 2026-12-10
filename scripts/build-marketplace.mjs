#!/usr/bin/env node
/**
 * Dựng gói marketplace gọn (profile `marketplace`) cho Claude / Antigravity / ChatGPT.
 *   node scripts/build-marketplace.mjs [--out dist]
 * Kết quả:
 *   dist/marketplace/        cây plugin (đặt ở GỐC nhánh `marketplace` để nộp Claude + Antigravity)
 *   dist/chatgpt-plugin.zip  gói "Agent Plugins" cho ChatGPT (trỏ tới máy chủ HTTPS của bạn)
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { zipDirectory } from './lib/zip.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outArg = process.argv.indexOf('--out')
const outRoot = path.resolve(root, outArg > 0 ? process.argv[outArg + 1] : 'dist')
const cfg = JSON.parse(fs.readFileSync(path.join(root, 'marketplace/config.json'), 'utf8'))
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
const profiles = JSON.parse(fs.readFileSync(path.join(root, 'knowledge/profiles.json'), 'utf8'))
const tests = JSON.parse(fs.readFileSync(path.join(root, 'marketplace/chatgpt.test-cases.json'), 'utf8'))
const sources = JSON.parse(fs.readFileSync(path.join(root, 'knowledge/official-sources.json'), 'utf8'))
const VERSION = pkg.version
const TOOLS = profiles.marketplace.tools

const LIB = ['canvas', 'toolkit', 'competence', 'official', 'facts', 'plagiarism', 'brief', 'skills', 'config', 'version', 'stats', 'table', 'cite', 'outline', 'glossary', 'timeline', 'checklist', 'prompt-lint', 'profile', 'mcp-core', 'capabilities', 'annotations']
const KNOWLEDGE = ['canvases', 'toolkits', 'competence', 'official-sources', 'skills', 'tool-descriptions.en', 'profiles']

const dir = path.join(outRoot, 'marketplace')

/** Bỏ định nghĩa tool ngoài allowlist khỏi mcp-core bản gọn: gói không chứa mã/mô tả của tính năng bị loại. */
function pruneCore() {
  const f = path.join(dir, 'lib/mcp-core.js')
  const lines = fs.readFileSync(f, 'utf8').split('\n')
  const start = lines.findIndex((l) => l.startsWith('const TOOLS = ['))
  const end = lines.findIndex((l, i) => i > start && l === ']')
  const kept = []
  for (let i = start + 1; i < end;) {
    if (lines[i] !== '  {') { kept.push(lines[i++]); continue }
    let j = i
    while (lines[j] !== '  },') j++
    const block = lines.slice(i, j + 1)
    const name = /name: '([a-z_]+)'/.exec(block.join('\n'))?.[1]
    if (TOOLS.includes(name)) kept.push(...block)
    i = j + 1
  }
  let out = [...lines.slice(0, start + 1), ...kept, ...lines.slice(end)].join('\n')
  out = out.replace(/const MODULES = \[[^\]]*\]/, () => `const MODULES = ${JSON.stringify(LIB.filter((m) => !['mcp-core', 'capabilities', 'annotations', 'profile', 'version'].includes(m)).concat([]))}`)
  fs.writeFileSync(f, out)
}
fs.rmSync(dir, { recursive: true, force: true })
const put = (rel, data) => { const f = path.join(dir, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, typeof data === 'string' ? data : JSON.stringify(data, null, 2) + '\n') }
const copy = (rel, to = rel) => { const f = path.join(dir, to); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.copyFileSync(path.join(root, rel), f) }

for (const m of LIB) copy(`lib/${m}.js`)
pruneCore()
for (const k of KNOWLEDGE) copy(`knowledge/${k}.json`)
copy('mcp.js'); copy('mcp-http.js'); copy('LICENSE'); copy('PRIVACY.md'); copy('TERMS.md'); copy('SUPPORT.md')
put('README.md', fs.readFileSync(path.join(root, 'marketplace/README.md'), 'utf8'))
put('skills/cerberus-katz/SKILL.md', fs.readFileSync(path.join(root, 'marketplace/SKILL.md'), 'utf8'))
fs.mkdirSync(path.join(dir, 'assets'), { recursive: true })
fs.copyFileSync(path.join(root, 'icon.png'), path.join(dir, 'assets/logo.png'))

// Khối không có trong bản gọn: khoá cứng, không thể bật.
put('lib/rt-env-guard.js', "export const RT_TOOLS = []\nexport function detectRedteamToolchain() { return { available: false, found: [] } }\n")
put('package.json', {
  name: cfg.name, version: VERSION, type: 'module', description: cfg.description, license: cfg.license,
  author: cfg.author.name, homepage: cfg.homepage, repository: { type: 'git', url: 'git+https://github.com/Love-or-tire/cerberus.git' },
  main: 'mcp.js', engines: { node: '>=18' }, scripts: { start: 'node mcp.js', 'start:http': 'node mcp-http.js' }, files: ['*']
})

const hosts = [...new Set(sources.sources.map((s) => { try { return new URL(s.url).hostname } catch { return null } }).filter(Boolean))].sort()
const listing = { icon: './assets/logo.png', documentationUrl: cfg.documentationUrl, supportUrl: cfg.supportUrl, privacyPolicyUrl: cfg.privacyPolicyUrl, termsOfServiceUrl: cfg.termsOfServiceUrl }

// ---- Claude
put('.claude-plugin/plugin.json', {
  name: cfg.name, displayName: cfg.displayName, version: VERSION, description: cfg.description,
  author: cfg.author, homepage: cfg.homepage, repository: cfg.repository, license: cfg.license, keywords: cfg.keywords,
  ...listing, network: { hosts }
})
const env = { KATZ_PROFILE: 'marketplace', KATZ_DATA_DIR: '${CLAUDE_PLUGIN_DATA}' }
put('.mcp.json', { mcpServers: { [cfg.name]: { command: 'node', args: ['${CLAUDE_PLUGIN_ROOT}/mcp.js'], env } } })

// ---- Antigravity
put('.antigravity-plugin/plugin.json', {
  name: cfg.name, displayName: cfg.displayName, description: cfg.description, version: VERSION,
  logo: './assets/logo.png', author: cfg.author.name, homepage: cfg.homepage, license: cfg.license,
  keywords: cfg.keywords, suggestedPrompts: cfg.suggestedPrompts
})
put('mcp_config.json', { mcpServers: { [cfg.name]: { command: 'node', args: ['${PLUGIN_ROOT}/mcp.js'], env: { KATZ_PROFILE: 'marketplace', KATZ_DATA_DIR: '${PLUGIN_ROOT}/.data' } } } })

// ---- ChatGPT (Agent Plugins)
const gpt = path.join(outRoot, 'chatgpt-plugin')
fs.rmSync(gpt, { recursive: true, force: true })
const gput = (rel, data) => { const f = path.join(gpt, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, typeof data === 'string' ? data : JSON.stringify(data, null, 2) + '\n') }
gput('plugin.json', {
  name: cfg.name, version: VERSION, description: cfg.description,
  extensions: {
    'com.openai.interface': {
      displayName: cfg.displayName, shortDescription: cfg.shortDescription, longDescription: cfg.longDescription,
      developerName: cfg.author.name, category: cfg.category, capabilities: ['Read'],
      websiteURL: cfg.homepage, supportURL: cfg.supportUrl, privacyPolicyURL: cfg.privacyPolicyUrl, termsOfServiceURL: cfg.termsOfServiceUrl,
      defaultPrompt: cfg.suggestedPrompts, logo: './assets/logo.png', composerIcon: './assets/logo.png'
    },
    'com.openai.review': { positive_test_cases: tests.positive, negative_test_cases: tests.negative, demo_recording_url: 'REPLACE-WITH-DEMO-VIDEO-URL' },
    'com.openai.publication': { countries: ['US', 'VN'], release_notes: `Version ${VERSION}: marketplace profile with 24 read-only tools.` }
  }
})
gput('mcp.json', { mcpServers: { [cfg.name]: { type: 'streamable-http', url: cfg.publicMcpUrl, extensions: { 'com.openai': { auth: { type: 'none' } } } } } })
gput('skills/cerberus-katz/SKILL.md', fs.readFileSync(path.join(root, 'marketplace/SKILL.md'), 'utf8'))
fs.mkdirSync(path.join(gpt, 'assets'), { recursive: true })
fs.copyFileSync(path.join(root, 'icon.png'), path.join(gpt, 'assets/logo.png'))
fs.writeFileSync(path.join(outRoot, 'chatgpt-plugin.zip'), zipDirectory(gpt))

console.log(`built ${dir} (${TOOLS.length} tools, v${VERSION}) + ${path.join(outRoot, 'chatgpt-plugin.zip')}`)
