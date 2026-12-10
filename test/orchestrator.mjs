import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { planPipeline, switchStage, matchKeywords, restoreBaseline, routeQuery, loadIntentDictionary } from '../lib/orchestrator.js'
import { load, save, ALL_TOOLS, GROUPS } from '../lib/capabilities.js'

process.env.KATZ_SWITCHES = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'orc-')), 'katz.config.json')
const off = { available: false, reason: 'Không có công cụ kiểm thử' }
const on = { available: true, reason: null, found: ['nmap'] }
const Q = 'Viết tiểu luận học thuật có số liệu và dàn ý chuẩn'

// từ điển khớp danh mục thật
const dict = loadIntentDictionary()
const ids = new Set(GROUPS.map(g => g.id))
for (const i of dict.intents) for (const f of Object.keys(i)) {
  if (/Tools$/.test(f)) for (const t of i[f]) assert.ok(ALL_TOOLS.includes(t), `${i.id}.${f}: ${t}`)
  if (/Groups$/.test(f)) for (const g of i[f]) assert.ok(ids.has(g), `${i.id}.${f}: ${g}`)
}

const s1 = planPipeline({ query: Q, stage: 'execute' }, { rtEnv: off })
assert.equal(s1.ok, true)
assert.ok(s1.currentEnableTools.includes('katz_outline'))
assert.equal(s1.autoApplied, false)
assert.ok(switchStage({ query: Q, stage: 'verify' }, { rtEnv: off }).currentEnableTools.includes('katz_claims'))
assert.ok(switchStage({ query: Q, stage: 'polish' }, { rtEnv: off }).ok)
assert.deepEqual(switchStage({ stage: 'idle' }, { rtEnv: off }).currentEnableGroups, ['core'])
assert.equal(planPipeline({ stage: 'execute' }).ok, false)
assert.equal(planPipeline({ query: 'x', stage: 'zzz' }).ok, false)

assert.deepEqual(matchKeywords('the reporter arrived', ['report']), [])
assert.deepEqual(matchKeywords('two essays', ['essay']), ['essay'])
const none = planPipeline({ query: 'hôm nay trời đẹp quá', stage: 'execute' }, { rtEnv: off })
assert.equal(none.unmatched, true)
assert.deepEqual(none.currentEnableGroups, ['core'])

// route không ghi cấu hình
const r = routeQuery({ query: 'tính độ lệch chuẩn và dựng bảng markdown' }, { rtEnv: off })
assert.ok(r.recommendedTools.includes('katz_stats'))
assert.equal(fs.existsSync(process.env.KATZ_SWITCHES), false)

// Red Team cần công cụ VÀ scope
const rtQ = 'Kiểm tra lỗ hổng CORS và chạy nmap'
const scope = 'hệ thống test của công ty A, có giấy ủy quyền'
assert.equal(planPipeline({ query: rtQ, scope }, { rtEnv: off }).redteamBlocked, true)
const noScope = planPipeline({ query: rtQ }, { rtEnv: on })
assert.match(noScope.redteamNote, /scope/)
assert.ok(!noScope.currentEnableGroups.includes('redteam'))
assert.ok(planPipeline({ query: rtQ, scope }, { rtEnv: on }).currentEnableGroups.includes('redteam'))

// autoApply: dryRun không ghi; ghi thật giữ nhóm không quản lý; restore trả baseline
save({ groups: { memory: true, skills: false } }, { rtEnv: off })
const before = load().groups
assert.equal(planPipeline({ query: Q, stage: 'execute', autoApply: true, dryRun: true }, { rtEnv: off }).dryRun, true)
assert.deepEqual(load().groups, before)
assert.equal(planPipeline({ query: Q, stage: 'polish', autoApply: true }, { rtEnv: off }).autoApplied, true)
assert.equal(load().groups.memory, true)
assert.equal(load().groups.skills, before.skills, 'nhóm chưa được quản lý giữ nguyên')
planPipeline({ query: Q, stage: 'idle', autoApply: true }, { rtEnv: off })
assert.equal(load().groups.core, true)
assert.equal(switchStage({ stage: 'restore' }, { rtEnv: off }).ok, true)
assert.deepEqual(load().groups, before)
assert.equal(restoreBaseline({}, { rtEnv: off }).ok, false)

// profile marketplace chỉ gợi ý tool nằm trong allowlist
process.env.KATZ_PROFILE = 'marketplace'
const mk = planPipeline({ query: Q, stage: 'polish' }, { rtEnv: off })
assert.ok(!mk.currentEnableTools.includes('katz_audit'))
delete process.env.KATZ_PROFILE

console.log('orchestrator.mjs: PASS')
