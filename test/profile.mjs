import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const data = fs.mkdtempSync(path.join(os.tmpdir(), 'katz-prof-'))
const port = 18800 + Math.floor(Math.random() * 100)
const child = spawn('node', ['mcp-http.js'], { cwd: root, env: { ...process.env, PORT: String(port), KATZ_PROFILE: 'marketplace', KATZ_DATA_DIR: data, OPENAI_APPS_CHALLENGE: 'tok-xyz', KATZ_RATE_LIMIT: '1000' }, stdio: 'ignore' })
const base = `http://127.0.0.1:${port}`
try {
  for (let i = 0; i < 50; i++) { try { if ((await fetch(base + '/health')).ok) break } catch {} await new Promise((r) => setTimeout(r, 100)) }
  const h = await (await fetch(base + '/health')).json()
  assert.equal(h.profile, 'marketplace')
  assert.equal(await (await fetch(base + '/.well-known/openai-apps-challenge')).text(), 'tok-xyz')
  const rpc = async (method, params) => (await (await fetch(base + '/mcp', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) })).json())
  const list = (await rpc('tools/list', {})).result.tools
  assert.equal(list.length, 24)
  for (const t of list) for (const k of ['readOnlyHint', 'destructiveHint', 'openWorldHint']) assert.equal(typeof t.annotations[k], 'boolean', `${t.name}.${k}`)
  for (const banned of ['katz_deai', 'katz_rt', 'katz_audit', 'katz_escalate', 'katz_council', 'katz_export', 'katz_learn', 'katz_arbiter']) assert.ok(!list.some((t) => t.name === banned), banned)
  const blocked = await rpc('tools/call', { name: 'katz_deai', arguments: { text: 'x' } })
  assert.ok(blocked.error || blocked.result?.isError, 'tool bị loại phải bị từ chối')
  const add = await rpc('tools/call', { name: 'katz_source', arguments: { action: 'add', url: 'https://example.com' } })
  assert.ok(add.error || add.result?.isError, 'katz_source add phải bị từ chối')
  const res = await fetch(base + '/mcp', { method: 'OPTIONS', headers: { origin: 'https://evil.example', 'access-control-request-method': 'POST' } })
  assert.equal(res.headers.get('access-control-allow-origin'), null)
  console.log('profile ok')
} finally { child.kill() }
