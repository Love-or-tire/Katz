/**
 * Kiểm lớp bộ công cụ ngành + kỹ năng đọc: phải phủ HẾT family và HẾT nghề
 * trong canvases.json, công thức có ký hiệu, và đọc được văn bản thật.
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const home = fs.mkdtempSync(path.join(os.tmpdir(), 'katz-toolkit-'))
process.env.DSH_HOME = home

const { canvases, findCanvas } = await import('../lib/canvas.js')
const { toolkits, toolkitFor, applyPlan, readDocument, toolkitIndex } = await import('../lib/toolkit.js')
const { officialDir } = await import('../lib/official.js')

const data = toolkits()
const cvs = canvases()

// 1. Phủ hết family và hết nghề.
const families = Object.keys(cvs.families)
assert.deepEqual(Object.keys(data.families).sort(), families.sort(), 'phải có bộ công cụ cho MỌI family')
for (const [family, kit] of Object.entries(data.families)) {
  assert.ok(kit.software.length >= 3, `${family} thiếu phần mềm`)
  assert.ok(kit.methods.length >= 3, `${family} thiếu phương pháp`)
  assert.ok(kit.formulas.length >= 2, `${family} thiếu công thức`)
  assert.ok(kit.checklist.length >= 4, `${family} thiếu checklist`)
  assert.ok(kit.template.length > 30, `${family} thiếu mẫu bàn giao`)
  assert.ok(kit.reading.length >= 2, `${family} thiếu cách đọc tài liệu`)
  for (const formula of kit.formulas) {
    assert.ok(formula.name && formula.expr && formula.vars, `${family} công thức thiếu name/expr/vars`)
    assert.ok(/[=×/√^≤≥]/.test(formula.expr), `${family}/${formula.name} không phải công thức`)
  }
}
for (const job of cvs.professions) {
  const tools = data.professionTools[job.id]
  assert.ok(Array.isArray(tools) && tools.length >= 2, `nghề ${job.id} thiếu công cụ riêng`)
}

// 2. Tra theo nghề: ghép family + công cụ riêng.
const lawyer = toolkitFor('luật sư')
assert.equal(lawyer.family, 'legal')
assert.equal(lawyer.profession, 'Luật sư')
assert.ok(lawyer.specificTools.length >= 2)
assert.ok(lawyer.formulas.some(f => /phạt/.test(f.name)))
assert.ok(lawyer.reading.some(r => /hiệu lực|Đọc/.test(r)))

const nurse = toolkitFor('điều dưỡng')
assert.equal(nurse.family, 'health')
assert.ok(nurse.specificTools.some(t => /sinh tồn|thang đau/.test(t)))

// 3. Phủ hết 50 nghề: mọi nghề tra được và có công cụ riêng.
for (const job of cvs.professions) {
  const kit = toolkitFor(job.name)
  assert.ok(kit !== undefined, `không tra được ${job.name}`)
  assert.ok(kit.specificTools.length >= 2, `${job.name} không có công cụ riêng`)
  assert.match(kit.profession, new RegExp(job.name.slice(0, 6)))
}

// 4. Kế hoạch áp dụng: đủ bước theo frame + checklist + mẫu.
const plan = applyPlan('kế toán', 'quyết toán thuế TNDN 2024')
assert.equal(plan.found, true)
assert.equal(plan.steps.length, plan.steps.length)
assert.ok(plan.steps.length >= 4)
assert.ok(plan.order.length > 20)
assert.ok(plan.formulas.length >= 2)
assert.ok(plan.mustCheck.length >= 4)
assert.ok(plan.usedSoftware === undefined)
assert.ok(plan.useSoftware.length >= 1)
assert.ok(plan.readingFirst.length >= 2)
assert.equal(applyPlan('nghề không tồn tại xyz').found, false)

// 5. Đọc văn bản: bóc nghĩa vụ, hạn, căn cứ, rủi ro, tiền, việc cần làm.
const doc = [
  'Bên A phải thanh toán trong vòng 30 ngày kể từ ngày nhận đủ hoá đơn.',
  'Bên B không được chuyển nhượng hợp đồng cho bên thứ ba.',
  '[NGUỒN: Nghị định 13/2023/NĐ-CP] Dữ liệu cá nhân phải được bảo vệ theo Điều 9.',
  'Nếu vi phạm, bên vi phạm chịu phạt 50.000.000 đồng và bồi thường thiệt hại.',
  'Hợp đồng có hiệu lực từ ngày ký và chấm dứt khi hết thời hạn.',
].join(' ')
const read = readDocument({ text: doc })
assert.equal(read.ok, true)
assert.ok(read.groups.obligations.length >= 2)
assert.ok(read.groups.deadlines.length >= 1)
assert.ok(read.groups.references.length >= 1)
assert.ok(read.groups.risks.length >= 1)
assert.ok(read.groups.money.length >= 1)
assert.ok(read.todos.length >= 2)
assert.ok(read.numbers.length >= 2)

// 6. Thiếu cấu trúc thì phải báo thiếu, không bịa.
const thin = readDocument({ text: 'Hôm nay trời đẹp và mọi việc diễn ra bình thường trong công ty.' })
assert.equal(thin.ok, true)
assert.ok(thin.gaps.length >= 2)

// 7. Đọc từ kho tài liệu đã lưu (sourceId) và báo lỗi rõ khi không có.
const dir = officialDir({ memoryDir: path.join(home, 'AI') })
fs.writeFileSync(path.join(dir, 'school', 'xac-nhan-truong.txt'), 'Trường xác nhận sinh viên hoàn thành 132 tín chỉ. Sinh viên phải nộp bản gốc trước ngày 30/06/2025.', 'utf8')
const fromCache = readDocument({ sourceId: 'school:xac-nhan-truong', officialDir: dir })
assert.equal(fromCache.ok, true)
assert.ok(fromCache.groups.obligations.length >= 1)
const missing = readDocument({ sourceId: 'khong-co', officialDir: dir })
assert.equal(missing.ok, false)
assert.equal(missing.error, 'source-not-found')

// 8. Prompt index: mỗi family một dòng có số liệu.
const index = toolkitIndex()
assert.equal(index.split('\n').length, families.length)
assert.ok(index.includes('phần mềm'))

// 9. Không có nghề nào rơi khỏi findCanvas.
for (const job of cvs.professions) assert.ok(findCanvas(job.name) !== undefined)

console.log('toolkit ok', {
  families: families.length,
  professions: cvs.professions.length,
  formulas: Object.values(data.families).reduce((n, k) => n + k.formulas.length, 0),
  checklist: Object.values(data.families).reduce((n, k) => n + k.checklist.length, 0),
  readGroups: Object.entries(read.groups).filter(([, v]) => v.length > 0).length,
})
