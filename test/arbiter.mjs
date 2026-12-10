import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  resolveConflict, planNaturalErrors, getLedger, clearLedger, validateSpec, arbiterSpec,
  checkLedgerConsistency, setLedgerFile, runArbiterTool,
} from '../lib/arbiter.js'

clearLedger()
const x02 = resolveConflict('X-02', 'thuật ngữ', { scope: 'bai-1' })
assert.equal(x02.ok, true)
assert.equal(x02.decision.winnerRank, 2)
assert.equal(getLedger().length, 1)
assert.equal(resolveConflict('x-02', 'thuật ngữ', { scope: 'bai-1' }).repeat, true)
assert.equal(getLedger().length, 1, 'lặp lại không ghi trùng')
assert.equal(resolveConflict('X-99').ok, false)
assert.equal(resolveConflict('__proto__').ok, false)
assert.equal(resolveConflict('constructor').ok, false)

// spec nhất quán + phát hiện phân xử ngược
assert.deepEqual(validateSpec(arbiterSpec()), [])
const bad = structuredClone(arbiterSpec())
bad.arbiter.conflicts['X-01'].winnerRank = 7
assert.ok(validateSpec(bad).some(p => p.includes('X-01') && p.includes('ngược thang')))
assert.equal(checkLedgerConsistency().ok, true)

// sổ bền
const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'arb-')), 'ledger.jsonl')
setLedgerFile(f); clearLedger()
resolveConflict('X-05', 'a')
setLedgerFile(null); clearLedger(); setLedgerFile(f)
assert.equal(getLedger().length, 1, 'nạp lại từ file')
setLedgerFile(null); clearLedger()

// ngân sách
const g5 = planNaturalErrors({ gear: '5', wordCount: 500 })
assert.deepEqual(g5.allowedErrors.map(e => e.code), ['N-01', 'N-09', 'N-11'])
assert.equal(g5.budget.max, 5)

const shortDoc = planNaturalErrors({ gear: '2', wordCount: 200, existingErrors: 2 })
assert.equal(shortDoc.budget.max, 2)
assert.equal(shortDoc.budget.remaining, 0)
assert.deepEqual(shortDoc.allowedErrors, [], 'hết ngân sách thì không gợi ý thêm lỗi')
assert.ok(shortDoc.overdoseWarning)

assert.equal(planNaturalErrors({ gear: '3', wordCount: 0 }).ok, false, 'wordCount 0 bị từ chối')
assert.equal(planNaturalErrors({ gear: '3', wordCount: -5 }).ok, false)
assert.equal(planNaturalErrors({ gear: '9' }).ok, false)
assert.equal(planNaturalErrors({ gear: 'mo' }).budget.max, 0)
assert.equal(planNaturalErrors({ gear: '3' }).wordCount, 500, 'mặc định 500')

// giới hạn từng mã được áp dụng
const used = planNaturalErrors({ gear: '3', wordCount: 500, usedErrors: { 'N-02': 1 } })
assert.ok(used.exhaustedErrors.includes('N-02'))
assert.ok(!used.allowedErrors.some(e => e.code === 'N-02'))
assert.equal(used.existingErrors, 1)
const n01 = used.allowedErrors.find(e => e.code === 'N-01')
assert.equal(n01.maxUses, 1)
assert.equal(planNaturalErrors({ gear: '3', wordCount: 1500 }).allowedErrors.find(e => e.code === 'N-01').maxUses, 5)

// vượt ngưỡng
assert.match(planNaturalErrors({ gear: '3', wordCount: 500, existingErrors: 9 }).overdoseWarning, /VƯỢT/)

// bài từ 300 từ: ngân sách không giảm so với dưới 300
assert.ok(planNaturalErrors({ gear: '3', wordCount: 300 }).budget.max >= planNaturalErrors({ gear: '3', wordCount: 299 }).budget.max)

// spec trả ra là bản sao
const s = runArbiterTool({ mode: 'spec' }); s.arbiter.code = 'HACK'
assert.equal(arbiterSpec().arbiter.code, 'ARB-1.0')
assert.equal(runArbiterTool({ mode: 'zzz' }).ok, false)

console.log('arbiter.mjs: PASS')
