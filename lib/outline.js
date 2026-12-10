/** Khung dàn ý xác định theo loại bài. Không bịa nội dung/số liệu: chỉ đặt câu hỏi dẫn. */
const TEMPLATES = {
  essay: [['Mở bài', ['Vấn đề là gì và vì sao quan trọng?', 'Luận điểm chính (một câu).']], ['Luận điểm 1', ['Lập luận', 'Bằng chứng [NGUỒN]', 'Phản biện có thể có']], ['Luận điểm 2', ['Lập luận', 'Bằng chứng [NGUỒN]', 'Phản biện có thể có']], ['Luận điểm 3', ['Lập luận', 'Bằng chứng [NGUỒN]', 'Phản biện có thể có']], ['Kết bài', ['Tóm lại luận điểm', 'Ý nghĩa / hạn chế']]],
  report: [['Tóm tắt điều hành', ['Kết luận chính', 'Khuyến nghị']], ['Bối cảnh & mục tiêu', ['Phạm vi', 'Câu hỏi cần trả lời']], ['Phương pháp & dữ liệu', ['Nguồn dữ liệu [NGUỒN]', 'Hạn chế']], ['Kết quả', ['Phát hiện 1 [ĐO]', 'Phát hiện 2 [ĐO]']], ['Thảo luận', ['Diễn giải', 'Rủi ro, giả định [GIẢ ĐỊNH]']], ['Kết luận & bước tiếp', ['Việc cần làm', 'Người phụ trách, hạn']], ['Phụ lục & tài liệu tham khảo', []]],
  thesis: [['Mở đầu', ['Lý do chọn đề tài', 'Mục tiêu, câu hỏi nghiên cứu', 'Đối tượng, phạm vi']], ['Tổng quan tài liệu', ['Khung lý thuyết [NGUỒN]', 'Khoảng trống nghiên cứu']], ['Phương pháp', ['Thiết kế', 'Mẫu, công cụ đo', 'Xử lý số liệu']], ['Kết quả', ['Mô tả', 'Kiểm định / so sánh']], ['Bàn luận', ['So với nghiên cứu trước', 'Hàm ý', 'Hạn chế']], ['Kết luận & kiến nghị', []], ['Tài liệu tham khảo', []]],
  proposal: [['Vấn đề', ['Ai gặp vấn đề, mức độ [ĐO]']], ['Giải pháp đề xuất', ['Nội dung', 'Khác gì phương án hiện có']], ['Kế hoạch & mốc', ['Giai đoạn', 'Sản phẩm bàn giao']], ['Nguồn lực & chi phí', ['Giả định [GIẢ ĐỊNH]']], ['Rủi ro', ['Rủi ro → biện pháp']], ['Tiêu chí thành công', ['Chỉ số đo được']]],
}

export function outline({ topic, type = 'essay', depth = 2 } = {}) {
  const t = String(topic ?? '').trim()
  if (!t) return { ok: false, error: 'Cần `topic`.' }
  if (!TEMPLATES[type]) return { ok: false, error: `type phải là: ${Object.keys(TEMPLATES).join(' | ')}.` }
  const d = depth === 1 ? 1 : 2
  const sections = TEMPLATES[type].map(([title, prompts], i) => ({ number: i + 1, title, ...(d === 2 && prompts.length ? { guidingPoints: prompts } : {}) }))
  const markdown = [`# ${t}`, ...sections.flatMap(s => [`${s.number}. **${s.title}**`, ...(s.guidingPoints ?? []).map(p => `   - ${p}`)])].join('\n')
  return { ok: true, topic: t, type, sections, markdown, note: 'Khung rỗng để bạn điền; không chứa dữ kiện. Mọi số liệu phải gắn [ĐO]/[NGUỒN]/[GIẢ ĐỊNH].' }
}
