/**
 * Kiểm năng lực phần mềm + quy trình đọc kết quả: phủ domain, mỗi phần mềm có
 * mustRead/units/mistakes/ask, mỗi readout có tiền đề → trình tự → báo cáo →
 * cờ đỏ → cảnh báo, và tra được bằng từ khoá tiếng Việt không dấu.
 */
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'

process.env.DSH_HOME = path.join(os.tmpdir(), `katz-comp-${Date.now()}`)

const { competence, competenceIndex, softwareFor, readoutFor, applyCompetence } = await import('../lib/competence.js')

const data = competence()

// 1. Phủ domain + trường bắt buộc.
const domains = Object.keys(data.domains)
assert.ok(domains.length >= 9, `phải có ≥9 lĩnh vực, nhận ${domains.length}`)
for (const [id, domain] of Object.entries(data.domains)) {
  assert.ok(domain.label.length > 3, `${id} thiếu nhãn`)
  assert.ok(domain.software.length >= 2, `${id} thiếu phần mềm`)
  assert.ok(domain.readouts.length >= 1, `${id} thiếu readout`)
  for (const software of domain.software) {
    assert.ok(software.name && software.use, `${id} phần mềm thiếu name/use`)
    assert.ok(Array.isArray(software.mustRead) && software.mustRead.length >= 3, `${software.name} thiếu mustRead`)
    assert.ok(typeof software.units === 'string' && software.units.length > 0, `${software.name} thiếu units`)
    assert.ok(Array.isArray(software.mistakes) && software.mistakes.length >= 1, `${software.name} thiếu mistakes`)
    assert.ok(typeof software.ask === 'string' && software.ask.length > 20, `${software.name} thiếu ask`)
  }
  for (const rid of domain.readouts) {
    assert.ok(data.readouts[rid] !== undefined, `${id} trỏ tới readout không tồn tại: ${rid}`)
  }
}

// 2. Mỗi readout đủ 5 phần.
for (const [id, readout] of Object.entries(data.readouts)) {
  assert.ok(readout.label.length > 5, `${id} thiếu label`)
  assert.ok(readout.prerequisites.length >= 1, `${id} thiếu tiền đề`)
  assert.ok(readout.sequence.length >= 5, `${id} thiếu trình tự đọc (cần ≥5 bước)`)
  assert.ok(readout.report.length >= 2, `${id} thiếu mục báo cáo`)
  assert.ok(readout.redFlags.length >= 1, `${id} thiếu cờ đỏ`)
  assert.ok(readout.cautions.length >= 1, `${id} thiếu cảnh báo`)
}

// 3. Tra phần mềm theo tên và theo việc.
const pacs = softwareFor('PACS')
assert.equal(pacs.found, true)
assert.equal(pacs.domain, 'medical-imaging')
assert.ok(pacs.software.mustRead.some(r => /W\/L|cửa sổ/i.test(r)))
assert.ok(pacs.software.units.includes('HU'))

const excel = softwareFor('Excel')
assert.equal(excel.found, true)
assert.equal(excel.domain, 'data-office')

const etabs = softwareFor('ETABS')
assert.ok(etabs.software.mustRead.some(r => /tổ hợp|chuyển vị/i.test(r)))

const byJob = softwareFor('đọc X-quang')
assert.equal(byJob.found, true)
assert.equal(byJob.domain, 'medical-imaging')

const byDomain = softwareFor('chẩn đoán hình ảnh')
assert.equal(byDomain.domain, 'medical-imaging')
assert.ok((byDomain.software !== undefined) || (byDomain.alsoInDomain?.length >= 1))

const nothing = softwareFor('phần mềm không tồn tại xyz')
assert.equal(nothing.found, false)
assert.ok(nothing.domains.length >= 9)

// 4. Tra quy trình đọc: id chính xác, tiếng Việt có dấu, không dấu, mô tả.
const chest = readoutFor('xray-chest')
assert.equal(chest.id, 'xray-chest')
assert.ok(chest.sequence.length >= 5)
assert.ok(chest.redFlags.some(f => /tràn khí/i.test(f)))

const vi = readoutFor('X-quang phổi')
assert.equal(vi.found, true)
assert.ok(['xray-chest', 'xray-bone'].includes(vi.id))

const ecg = readoutFor('điện tâm đồ')
assert.equal(ecg.found ?? true, true)
assert.ok(ecg.sequence.some(s => /tần số|QT/i.test(s)))

const lab = readoutFor('xét nghiệm máu')
assert.ok(lab.found === true)
assert.ok(lab.redFlags.length >= 2)

const logRead = readoutFor('log hệ thống')
assert.equal(logRead.id, 'log-trace')

const listed = readoutFor('')
assert.ok(listed.readouts.length >= 10)

// 5. Ghép nghề + phần mềm.
const joint = applyCompetence('bác sĩ đa khoa', 'xray-chest')
assert.ok(joint.readout.sequence.length >= 5)
assert.ok(joint.readout.redFlags.length >= 1)
const joint2 = applyCompetence('kế toán', 'MISA')
assert.ok(joint2.software.name.includes('MISA'))
assert.ok(joint2.rule.length > 20)

// 6. Index cho prompt gọn nhưng đủ domain.
const index = competenceIndex()
assert.equal(index.split('\n').length, domains.length)
assert.ok(index.includes('PACS'))

console.log('competence ok', {
  domains: domains.length,
  software: Object.values(data.domains).reduce((n, d) => n + d.software.length, 0),
  readouts: Object.keys(data.readouts).length,
  readoutSteps: Object.values(data.readouts).reduce((n, r) => n + r.sequence.length, 0),
})
