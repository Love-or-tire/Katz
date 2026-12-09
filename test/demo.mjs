/**
 * Demo năng lực: chạy thật từng module và in số liệu để đối chiếu, không mô tả suông.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const home = fs.mkdtempSync(path.join(os.tmpdir(), 'katz-demo-'))
process.env.DSH_HOME = home

const { loadConfig } = await import('../lib/config.js')
const { audit } = await import('../lib/audit.js')
const { deai } = await import('../lib/deai.js')
const { claims } = await import('../lib/facts.js')
const { brief } = await import('../lib/brief.js')
const { compare } = await import('../lib/plagiarism.js')
const { escalateStep } = await import('../lib/escalate.js')
const { findCanvas, professionIndex } = await import('../lib/canvas.js')
const { record, recall, stats } = await import('../lib/memory.js')

const cfg = loadConfig({ memoryDir: path.join(home, 'AI') })
const line = (n, text) => console.log(`${String(n).padStart(2)}. ${text}`)

line(1, `Canvas: ${professionIndex().split('\n').length} nhóm nghề trong prompt`)
const canvas = findCanvas('luật sư')
line(2, `Tra nghề "luật sư" → ${canvas.profession} | chuẩn: ${canvas.standard} | frame: ${canvas.frame.join(' · ')}`)
line(2, `   độ đo: ${canvas.specific.metric} | bẫy: ${canvas.specific.trap}`)

const ai = 'Trong thế giới hiện nay, việc quản trị rủi ro đóng vai trò vô cùng quan trọng. Không chỉ giúp giảm tổn thất mà còn nâng cao hiệu quả toàn diện. Nhìn chung, đây là giải pháp toàn diện. Theo nghiên cứu, 68% doanh nghiệp thất bại trong 3 năm đầu. Hy vọng bài viết này giúp bạn.'
const a = audit(ai, { threshold: 82 })
line(3, `Audit văn AI: ${a.humanScore}/100 (${a.verdict}) | ${a.flags.length} cờ | nhịp sd=${a.rhythm.sd} | sản phẩm=${a.structure.hasProduct}`)
line(3, `   nặng nhất: ${a.flags.slice(0, 3).map(f => `${f.id}×${f.count}(${f.weight})`).join(', ')}`)

const d = deai(ai, { threshold: 82 })
line(4, `De-AI: ${d.before.score} → ${d.after.score} điểm | xoá ${d.removed.length} câu, thay ${d.replaced.length} cụm`)
line(4, `   còn lại: "${d.text.slice(0, 150)}..."`)

const c = claims(ai)
line(5, `Kiểm số liệu: ${c.verdict} | ${c.numbers} số, ${c.labeled} có nhãn, ${c.unlabeledCount} câu thiếu nhãn`)
line(5, `   nghi vấn: ${c.unlabeled.filter(u => u.suspicious).map(u => u.numbers.join(',')).join(' / ') || 'không'}`)

const long = 'Dòng tiền quý ba âm 320 triệu đồng nên phải giãn tiến độ thanh toán. '.repeat(6)
  + 'Đoạn này lan man về thời tiết và cảm xúc, không có số liệu. '.repeat(4)
  + 'Chốt lại: cắt 2 hạng mục chưa cấp thiết để giữ tồn quỹ trên 500 triệu. '.repeat(3)
const b = brief(long, { maxChars: 400 })
line(6, `Brief: ${long.length} → ${b.brief.length} ký tự (còn ${b.ratio}%), giữ ${b.kept}/${b.total} câu, tiết kiệm ${b.savedChars} ký tự`)

const src = 'Hệ thống đo lường hiệu năng theo từng phút và ghi lại mọi sai lệch vượt ngưỡng cho phép của cấu hình.'
const p = compare(`${src} Phần thêm mới nói về nông nghiệp.`, [src], { threshold: 12 })
line(7, `Đạo văn: containment ${p.containment}% (${p.verdict}), span trùng ${p.spans[0]?.length ?? 0} token`)

const r1 = escalateStep(cfg, { text: ai, key: 'demo' })
const r2 = escalateStep(cfg, { text: ai, key: 'demo' })
line(8, `Leo thang: vòng 1 đổi "${r1.changed.id}" → vòng 2 đổi "${r2.changed.id}" (không lặp) | trần ${cfg.escalationRounds}`)

record(cfg, { kind: 'rule', prompt: 'Viết mở bài phân tích tài chính, email demo@abc.vn', answer: 'Vào thẳng bảng dòng tiền, bỏ mở bài bối cảnh.', industry: 'tài chính' })
const hits = recall(cfg, 'dòng tiền tài chính', 3)
const st = stats(cfg)
line(9, `Sổ học: đã ghi ${st.learned} mẩu, PII đã che, tra lại ${hits.hits.length} kết quả: "${hits.hits[0]?.text}"`)
line(10, `Bộ nhớ: ${st.memoryDir} | cloud=${st.cloud} | queue=${st.queued}`)
