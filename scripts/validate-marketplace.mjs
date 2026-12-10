#!/usr/bin/env node
/** Kiểm tra gói đã dựng theo checklist Claude / OpenAI / Antigravity. `node scripts/validate-marketplace.mjs [dist]` */
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.resolve(root, process.argv[2] ?? 'dist')
const dir = path.join(dist, 'marketplace')
const gpt = path.join(dist, 'chatgpt-plugin')
const errors = [], warns = []
const err = (m) => errors.push(m)
const J = (f) => JSON.parse(fs.readFileSync(f, 'utf8'))
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)])
const pngSize = (f) => { const b = fs.readFileSync(f); return b.slice(0, 8).toString('hex') === '89504e470d0a1a0a' ? [b.readUInt32BE(16), b.readUInt32BE(20)] : null }
const https = (u) => typeof u === 'string' && /^https:\/\//.test(u)

if (!fs.existsSync(dir)) { console.error('Chưa build: chạy node scripts/build-marketplace.mjs'); process.exit(2) }

// ---- Claude
const files = walk(dir)
if (files.length > 512) err(`claude: ${files.length} file > 512`)
for (const f of files) {
  const rel = path.relative(dir, f)
  if (fs.lstatSync(f).isSymbolicLink()) err(`claude: symlink ${rel}`)
  if (/\.DS_Store$/.test(rel)) err(`claude: ${rel}`)
  if (!/\.(png|jpe?g|gif|webp|woff2?|ttf|otf)$/i.test(rel) && fs.statSync(f).size >= 256 * 1024) err(`claude: ${rel} >= 256 KiB`)
  if (/\.(exe|dll|so|dylib|bin|wasm|zip|tgz)$/i.test(rel)) err(`claude: file nhị phân ${rel}`)
  if (/\.(js|mjs|json|md)$/.test(rel)) {
    const t = fs.readFileSync(f, 'utf8')
    if (/(sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{30,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY)/.test(t)) err(`claude: có vẻ lộ bí mật trong ${rel}`)
    if (/npx\s+-y\s+[^@\s]+(\s|$)/.test(t) && rel.endsWith('.json')) err(`claude: npx chưa ghim phiên bản trong ${rel}`)
  }
}
const cp = J(path.join(dir, '.claude-plugin/plugin.json'))
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(cp.name)) err('claude: name phải kebab-case')
if (/claude|anthropic|official/i.test(cp.name + cp.displayName)) err('claude: tên chứa từ dành riêng')
for (const k of ['privacyPolicyUrl', 'termsOfServiceUrl', 'supportUrl', 'documentationUrl']) if (!https(cp[k])) err(`claude: ${k} phải https`)
const words = fs.readFileSync(path.join(dir, 'README.md'), 'utf8').split(/\s+/).filter(Boolean).length
if (words < 40) err('claude: README < 40 từ')
if (!fs.existsSync(path.join(dir, 'LICENSE'))) err('claude: thiếu LICENSE')
const mcp = J(path.join(dir, '.mcp.json'))
for (const s of Object.values(mcp.mcpServers)) {
  if (s.command !== 'node' || !s.args.every((a) => a === '' || a.includes('${CLAUDE_PLUGIN_ROOT}'))) err('claude: máy chủ MCP phải chạy file trong plugin')
  if (!fs.existsSync(path.join(dir, s.args[0].replace('${CLAUDE_PLUGIN_ROOT}/', '')))) err('claude: file MCP không tồn tại')
}
const cliv = spawnSync('claude', ['plugin', 'validate', dir], { encoding: 'utf8' })
if (cliv.error) warns.push('bỏ qua `claude plugin validate` (không có CLI)')
else if (cliv.status !== 0) err('claude plugin validate: ' + (cliv.stdout + cliv.stderr).trim().slice(0, 400))

// ---- Antigravity
const ag = J(path.join(dir, '.antigravity-plugin/plugin.json'))
for (const k of ['name', 'displayName', 'description', 'version', 'logo', 'author']) if (!ag[k]) err(`antigravity: thiếu ${k}`)
if (ag.description && (ag.description.length < 60 || ag.description.length > 200)) warns.push(`antigravity: description ${ag.description.length} ký tự (nên ~120–160)`)
if (/^(antigravity|gemini|claude|cursor)/i.test(ag.name)) err('antigravity: tên không được mở đầu bằng tên hãng')
if ((ag.suggestedPrompts ?? []).length > 3) err('antigravity: suggestedPrompts > 3')
const lg = pngSize(path.join(dir, ag.logo)); if (!lg || lg[0] < 128 || lg[0] !== lg[1]) err('antigravity: logo phải PNG vuông ≥ 128px')
if (!fs.existsSync(path.join(dir, 'mcp_config.json'))) err('antigravity: thiếu mcp_config.json')
if (!fs.existsSync(path.join(dir, 'skills/cerberus-katz/SKILL.md'))) err('antigravity: thiếu SKILL.md')

// ---- ChatGPT
const gp = J(path.join(gpt, 'plugin.json'))
const ui = gp.extensions['com.openai.interface'], rv = gp.extensions['com.openai.review']
if (ui.displayName.length > 30 || ui.shortDescription.length > 30) err('chatgpt: displayName/shortDescription > 30 ký tự')
if (/mcp|plugin/i.test(ui.displayName)) err('chatgpt: tên không được chứa MCP/Plugin')
for (const k of ['websiteURL', 'supportURL', 'privacyPolicyURL', 'termsOfServiceURL']) if (!https(ui[k])) err(`chatgpt: ${k} phải https`)
if ((ui.defaultPrompt ?? []).length > 3) err('chatgpt: defaultPrompt > 3')
if (rv.positive_test_cases.length < 5 || rv.negative_test_cases.length < 3) err('chatgpt: cần ≥5 ca dương và ≥3 ca âm')
if (/\$|%\s*off|free|giảm giá/i.test(ui.longDescription)) warns.push('chatgpt: longDescription có thể chứa giá/khuyến mãi')
const gm = J(path.join(gpt, 'mcp.json')), gs = Object.values(gm.mcpServers)
if (gs.length !== 1 || gs[0].type !== 'streamable-http') err('chatgpt: đúng 1 máy chủ streamable-http')
if (/REPLACE-WITH/.test(gs[0].url)) warns.push('chatgpt: còn placeholder publicMcpUrl / demo_recording_url — điền trước khi nộp')
else if (!https(gs[0].url)) err('chatgpt: url MCP phải https')
if (JSON.stringify(gm).match(/Authorization|Bearer|api[_-]?key/i)) err('chatgpt: không được kèm khoá/bearer')
if (!fs.existsSync(path.join(dist, 'chatgpt-plugin.zip'))) err('chatgpt: thiếu zip')

// ---- Annotation thực tế
const probe = spawnSync('node', ['-e', `
  process.env.KATZ_PROFILE='marketplace'
  const m = await import(${JSON.stringify(path.join(dir, 'lib/mcp-core.js'))})
  const {enabledTools, load} = await import(${JSON.stringify(path.join(dir, 'lib/capabilities.js'))})
  const names = enabledTools(load()); const t = m.TOOLS.filter(x => names.includes(x.name))
  console.log(JSON.stringify(t.map(x => [x.name, ['readOnlyHint','destructiveHint','openWorldHint'].every(k => typeof x.annotations?.[k] === 'boolean')])))
`, '--input-type=module'], { encoding: 'utf8', env: { ...process.env, KATZ_PROFILE: 'marketplace', KATZ_DATA_DIR: fs.mkdtempSync('/tmp/kv-') } })
try {
  const list = JSON.parse(probe.stdout.trim().split('\n').pop())
  if (list.length !== 24) err(`profile: ${list.length} tool thay vì 24`)
  for (const [n, ok] of list) if (!ok) err(`annotation thiếu: ${n}`)
} catch { err('không thăm dò được danh sách tool: ' + (probe.stderr || probe.stdout).slice(0, 300)) }

for (const w of warns) console.log('⚠', w)
for (const e of errors) console.log('✗', e)
console.log(errors.length ? `FAIL (${errors.length} lỗi)` : 'PASS')
process.exit(errors.length ? 1 : 0)
