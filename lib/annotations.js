/**
 * Annotations MCP cho MỌI tool (ChatGPT yêu cầu 3 hint là boolean tường minh).
 * readOnly=true chỉ khi tool không ghi gì (kể cả cache/log/cấu hình).
 * openWorld=true khi tool chạm Internet công khai.
 */
const ro = (title, extra = {}) => ({ title, readOnly: true, destructive: false, idempotent: true, openWorld: false, ...extra })
const rw = (title, extra = {}) => ({ title, readOnly: false, destructive: false, idempotent: false, openWorld: false, ...extra })

export const ANNOTATIONS = {
  katz_status: ro('Trạng thái Katz'),
  katz_canvas: ro('Khung canvas theo nghề'),
  katz_toolkit: ro('Bộ công cụ ngành'),
  katz_apply: ro('Kế hoạch áp dụng theo nghề'),
  katz_read: ro('Đọc tài liệu'),
  katz_software: ro('Thẻ phần mềm chuyên ngành'),
  katz_readout: ro('Quy trình đọc kết quả'),
  katz_competence: ro('Thẻ năng lực theo ngành'),
  katz_glossary: ro('Trích thuật ngữ'),
  katz_claims: ro('Kiểm số liệu thiếu nhãn'),
  katz_plagiarism: ro('So trùng văn bản'),
  katz_brief: ro('Nén văn bản'),
  katz_outline: ro('Dàn ý'),
  katz_cite: ro('Định dạng trích dẫn'),
  katz_stats: ro('Thống kê mô tả'),
  katz_table: ro('Dựng bảng Markdown'),
  katz_timeline: ro('Lập lịch công việc'),
  katz_checklist: ro('Checklist nghiệm thu'),
  katz_prompt_lint: ro('Soát prompt'),
  katz_youtube: ro('Cách tra YouTube theo ngành'),
  katz_docs: ro('Cách tra tài liệu chuyên môn'),
  katz_howto: ro('Cách dùng phần mềm'),
  katz_reason: ro('Khung suy luận'),
  katz_route: ro('Định tuyến câu hỏi'),
  katz_audit: ro('Chấm văn phong'),
  katz_deai: ro('Sửa cơ học văn phong'),
  katz_arbiter: rw('Trọng Tài & Lỗi Tự Nhiên', { idempotent: false }),
  katz_source: rw('Kho tài liệu chính thống', { openWorld: true }),
  katz_pipeline: rw('Điều phối nhóm tool'),
  katz_escalate: rw('Vòng leo thang debug'),
  katz_export: rw('Xuất bộ luật ra file'),
  katz_learn: rw('Ghi sổ học'),
  katz_recall: ro('Tra sổ học'),
  katz_council: rw('Hội đồng đa mô hình', { openWorld: true }),
  katz_rt: ro('Tiện ích redteam (cục bộ)'),
}
