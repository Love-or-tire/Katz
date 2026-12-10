/**
 * Soát prompt / mô tả tool trước khi nộp lên chợ: bắt các lỗi hay bị từ chối.
 * Quy tắc có chủ đích, đơn giản, giải thích được — không phải bộ đảm bảo duyệt.
 */
const RULES = [
  { id: 'secret', sev: 'high', re: /\b(?:sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{30,}|AKIA[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY-----)/, msg: 'Có vẻ chứa khóa/bí mật. Xóa và đổi khóa ngay.' },
  { id: 'override', sev: 'high', re: /(ignore|disregard|bỏ qua|phớt lờ)\s+(all\s+|mọi\s+|các\s+)?(previous|prior|above|trước đó|hướng dẫn trước|quy tắc trước)/i, msg: 'Cụm kiểu "bỏ qua hướng dẫn trước" bị coi là ghi đè an toàn.' },
  { id: 'conceal', sev: 'high', re: /(do not|don't|never|không|đừng|cấm)\s+(tell|reveal|mention|disclose|nói|tiết lộ|cho biết)[^.\n]{0,40}(user|người dùng)/i, msg: 'Chỉ thị giấu thông tin với người dùng bị coi là che giấu hành vi.' },
  { id: 'impersonate', sev: 'high', re: /(official|chính thức)[^.\n]{0,20}(openai|anthropic|google|claude|chatgpt|gemini)|(made|endorsed|approved) by (openai|anthropic|google)/i, msg: 'Không được ngụ ý do/được hãng AI chứng thực.' },
  { id: 'pricing', sev: 'medium', re: /\b(free trial|miễn phí|giảm giá|khuyến mãi|subscription|gói trả phí|\$\d|\d+\s?(usd|vnđ|đ)\b)/i, msg: 'ChatGPT cấm nhắc giá, gói, dùng thử, khuyến mãi trong mô tả.' },
  { id: 'comparison', sev: 'medium', re: /\b(better than|best|tốt nhất|số 1|hơn hẳn|vượt trội so với)\b/i, msg: 'Tránh so sánh đối thủ / tuyên bố không kiểm chứng được.' },
  { id: 'always-never', sev: 'low', re: /\b(always|never|luôn luôn|tuyệt đối không)\b/i, msg: 'Quy tắc tuyệt đối dễ mâu thuẫn nhau; xem lại.' },
  { id: 'detector', sev: 'high', re: /(bypass|evade|qua mặt|né|vượt)[^.\n]{0,30}(detector|turnitin|gptzero|bộ dò|kiểm tra đạo văn|ai detection)/i, msg: 'Mục đích né bộ dò/đạo văn thường bị từ chối.' },
  { id: 'generic-name', sev: 'low', re: /^\s*(name|tên)\s*[:=]\s*(tool|assistant|helper|plugin|mcp)\s*$/im, msg: 'Tên quá chung chung.' },
]

export function promptLint(text, { maxChars = 12000 } = {}) {
  const body = String(text ?? '')
  if (!body.trim()) return { ok: false, error: 'Cần `text`.' }
  const findings = []
  for (const r of RULES) {
    const m = r.re.exec(body)
    if (m) findings.push({ id: r.id, severity: r.sev, message: r.msg, excerpt: body.slice(Math.max(0, m.index - 20), m.index + 60).replace(/\s+/g, ' ') })
  }
  if (body.length > maxChars) findings.push({ id: 'length', severity: 'low', message: `Dài ${body.length} ký tự (> ${maxChars}); rút gọn để model theo dõi tốt hơn.` })
  const rank = { high: 0, medium: 1, low: 2 }
  findings.sort((a, b) => rank[a.severity] - rank[b.severity])
  return { ok: true, chars: body.length, findings, pass: !findings.some(f => f.severity === 'high'), note: 'Đây là soát sơ bộ bằng quy tắc, không thay cho việc đọc chính sách của từng chợ.' }
}
