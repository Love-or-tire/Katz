import assert from 'node:assert/strict'
import { switchStage, matchIntents, groupsForStage } from '../lib/orchestrator.js'
import { defaults } from '../lib/capabilities.js'

const cfg = defaults()

// 1. Từ khoá học thuật khớp ý định, chặng execute không được bật council/redteam
const m = matchIntents('Viết tiểu luận học thuật có dàn ý')
assert.ok(m.length > 0, 'phải khớp ít nhất một ý định')
const r1 = switchStage({ query: 'Viết tiểu luận học thuật có dàn ý', stage: 'execute' }, { config: cfg })
assert.equal(r1.ok, true)
assert.equal(r1.activeStage, 'execute')
assert.ok(!r1.groupsOn.includes('council') && !r1.groupsOn.includes('redteam'))
assert.ok(r1.groupsOn.includes('core') && r1.groupsOn.includes('memory'))

// 2. Chặng verify: không còn nhóm industry (chỉ dùng cho execute)
const g2 = groupsForStage('verify', [])
assert.ok(g2.includes('sources') && g2.includes('writing'))
assert.ok(!g2.includes('industry'))

// 3. Chặng idle: chỉ core và memory
const r4 = switchStage({ stage: 'idle' }, { config: cfg })
assert.deepEqual(r4.groupsOn.sort(), ['core', 'memory'])

// 4. Stage sai bị từ chối
assert.equal(switchStage({ stage: 'abc' }, { config: cfg }).ok, false)

// 5. Mặc định không ghi đĩa (autoApply không bật)
assert.equal(r1.saved, false)
console.log('pipeline tests ok')
