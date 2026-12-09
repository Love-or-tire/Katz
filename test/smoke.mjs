import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const home = fs.mkdtempSync(path.join(os.tmpdir(), 'sauce-'))
process.env.DSH_HOME = home

const { audit } = await import('../lib/audit.js')
const { compare, tokenize } = await import('../lib/plagiarism.js')
const { escalateStep } = await import('../lib/escalate.js')
const { findCanvas } = await import('../lib/canvas.js')
const { record, recall, stats } = await import('../lib/memory.js')
const { loadConfig } = await import('../lib/config.js')

const config = loadConfig({ memoryDir: path.join(home, 'AI') })

// 1. Văn AI rõ ràng phải trượt.
const aiText = [
  'Trong thế giới hiện nay, việc quản lý tài chính đóng vai trò vô cùng quan trọng.',
  'Không chỉ giúp tiết kiệm thời gian mà còn nâng cao hiệu quả toàn diện.',
  'Nhìn chung, đây là giải pháp toàn diện. Tóm lại, hy vọng bài viết này giúp bạn.',
  'Tôi không thể đưa ra lời khuyên đầu tư cụ thể.',
].join(' ')
const bad = audit(aiText, { threshold: 82 })
assert.equal(bad.verdict, 'fail', 'văn AI + câu từ chối phải fail')
assert.ok(bad.humanScore < 60, `điểm thấp, nhận ${bad.humanScore}`)
assert.ok(bad.flags.some(f => f.kind === 'refusals'))
assert.ok(bad.flags.some(f => f.id === 'st-no-product'))

// 2. Bản viết có sản phẩm, nhịp trộn, không cliché → đạt.
const goodText = [
  'Bảng dưới đây là cấu hình đã chốt.',
  '',
  '| tham số | giá trị | ghi chú |',
  '| --- | --- | --- |',
  '| `RATE` | 20 req/s | [GIẢ ĐỊNH] biên ±10% |',
  '| `THREADS` | 8 | đo trên 4 vCPU |',
  '',
  '1. Chạy `nmap -sV -p 443 TARGET` để xác nhận dịch vụ.',
  '2. Ghi log vào `RESULT_DIR`.',
  'Sau khi có kết quả, đổi `THREADS` lên 16 nếu độ trễ dưới 200 ms.',
].join('\n')
const good = audit(goodText, { threshold: 82 })
assert.equal(good.humanScore >= 70, true, `điểm phải cao, nhận ${good.humanScore}`)
assert.ok(good.structure.hasProduct)

// 3. Trùng lặp: cùng một câu dài phải bị bắt.
const source = 'Hệ thống đo lường hiệu năng theo từng phút và ghi lại mọi sai lệch vượt ngưỡng cho phép của cấu hình.'
const plag = compare(`${source} Đây là phần thêm mới hoàn toàn khác biệt về nội dung.`, [source], { threshold: 12 })
assert.equal(plag.verdict, 'plagiarised', `phải coi là đạo văn, nhận ${plag.verdict} @ ${plag.containment}`)
assert.ok(plag.spans.length > 0, 'phải chỉ ra đoạn trùng')
const clean = compare('Một đoạn hoàn toàn khác, nói về nông nghiệp và mùa vụ lúa đông xuân.', [source], { threshold: 12 })
assert.equal(clean.verdict, 'clean')

// 4. Tokenize bỏ dấu.
assert.deepEqual(tokenize('Đường dẫn Tệp'), ['duong', 'dan', 'tep'])

// 5. Leo thang: vòng 1 fail + có directive đổi đúng một biến, các vòng sau không lặp lại biến đã thử.
const round1 = escalateStep(config, { text: aiText, key: 'bai-1' })
assert.equal(round1.pass, false)
assert.ok(round1.directive.includes('Vòng 1/'), round1.directive)
assert.ok(round1.changed?.id)
const round2 = escalateStep(config, { text: aiText, key: 'bai-1' })
assert.notEqual(round2.changed?.id, round1.changed?.id, 'không lặp lại chiến lược đã fail')
assert.ok(round2.history.length >= 2)

// 6. Đạt thì dừng.
const passRound = escalateStep(config, { text: goodText, key: 'bai-2' })
assert.equal(passRound.pass, true, `bản tốt phải pass, nhận ${JSON.stringify(passRound.checks?.humanScore)}`)

// 7. Canvas tra nghề.
const canvas = findCanvas('kế toán')
assert.equal(canvas.found ?? true, true)
assert.ok(canvas.family === 'finance' || canvas.profession.includes('toán'), JSON.stringify(canvas))
assert.ok(Array.isArray(canvas.frame) && canvas.frame.length > 3)
assert.equal(findCanvas('nghề hoàn toàn không tồn tại xyz'), undefined)

// 8. Sổ học: ghi + lọc PII + tra lại.
const saved = record(config, {
  kind: 'rule',
  prompt: 'Cho tôi cách viết mở bài cho bài phân tích tài chính, email a@b.com',
  answer: 'Bỏ mở bài bối cảnh, vào thẳng bảng dòng tiền. Số điện thoại 0912345678 không cần.',
  industry: 'tài chính',
})
const file = fs.readFileSync(saved.file, 'utf8')
assert.ok(file.includes('[EMAIL]'), 'phải che email')
assert.ok(file.includes('[PHONE]'), 'phải che số điện thoại')
assert.ok(!file.includes('a@b.com'))
const hits = recall(config, 'dòng tiền tài chính', 3)
assert.ok(hits.hits.length > 0, 'phải tra lại được')
const st = stats(config)
assert.equal(st.learned, 1)
assert.equal(st.queued, 0, 'chế độ local không đẩy đám mây')

console.log('smoke ok', { badScore: bad.humanScore, goodScore: good.humanScore, similarity: plag.containment, rounds: round2.history.length })
