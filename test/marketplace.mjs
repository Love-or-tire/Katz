import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'katz-mp-'))
const run = (...a) => spawnSync('node', a, { cwd: root, encoding: 'utf8' })
const b = run('scripts/build-marketplace.mjs', '--out', out); assert.equal(b.status, 0, b.stderr)
const v = run('scripts/validate-marketplace.mjs', out); assert.equal(v.status, 0, v.stdout + v.stderr)
const banned = ['deai.js', 'redteam.js', 'council.js', 'escalate.js', 'memory.js', 'export.js', 'providers.js', 'audit.js', 'orchestrator.js', 'arbiter.js']
for (const f of banned) assert.ok(!fs.existsSync(path.join(out, 'marketplace/lib', f)), `${f} không được có trong gói`)
assert.ok(fs.statSync(path.join(out, 'chatgpt-plugin.zip')).size > 1000)
console.log('marketplace ok')
