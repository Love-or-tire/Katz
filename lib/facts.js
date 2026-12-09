/**
 * Kiểm "có bịa số liệu không": bóc mọi câu chứa số, xem câu đó có nhãn
 * [ĐO] / [NGUỒN: ...] / [GIẢ ĐỊNH] hay không. Khối ``` và dòng bảng phân cách
 * được miễn (đó là code/dữ liệu, không phải câu khẳng định).
 */

const LABEL = /\[(ĐO|DO|NGUỒN|NGUON|GIẢ ĐỊNH|GIA DINH)[^\]]*\]/iu
/** Câu vừa có số vừa viện dẫn nguồn mơ hồ: dấu hiệu bịa rõ nhất. */
const SUSPICIOUS = /(theo\s+(nghiên cứu|thống kê|khảo sát|báo cáo|nhiều tài liệu)|nhiều\s+(nghiên cứu|chuyên gia)|các chuyên gia|đa số|phần lớn người)/iu
const NUMBER = /(?:^|[^\w])(\d{1,3}(?:[.,]\d+)*|\d+)(?:\s?(%|‰|triệu|tỷ|tỉ|đồng|vnd|usd|kg|g|tấn|mm|cm|m|km|m2|m3|phút|giờ|ngày|tuần|tháng|năm|lần|req\/s))?/giu

/**
 * @param {string} text - văn bản cần kiểm.
 * @returns {object} danh sách câu thiếu nhãn + kết luận.
 */
export function claims(text) {
  const body = String(text ?? '')
  const stripped = body.replace(/```[\s\S]*?```/g, '\n')
  const lines = stripped.split('\n')
  const unlabeled = []
  let total = 0
  let labeled = 0

  for (const line of lines) {
    if (/^\s*\|?[\s:|-]+\|?\s*$/.test(line)) continue // dòng phân cách bảng
    const sentences = line.split(/(?<=[.!?…;])\s+/)
    for (const sentence of sentences) {
      if (sentence.trim().length < 8) continue
      const numbers = [...sentence.matchAll(NUMBER)].filter(m => !/^\d{1,2}\.$/.test(m[0]))
      if (numbers.length === 0) continue
      total += numbers.length
      if (LABEL.test(sentence)) {
        labeled += numbers.length
        continue
      }
      unlabeled.push({
        sentence: clip(sentence),
        numbers: numbers.slice(0, 4).map(m => m[0].trim()),
        suspicious: SUSPICIOUS.test(sentence),
      })
    }
  }

  const suspicious = unlabeled.filter(item => item.suspicious).length
  const verdict = total === 0
    ? 'no-numbers'
    : unlabeled.length === 0 ? 'clean'
      : suspicious > 0 || unlabeled.length > 2 ? 'fabricated-risk'
        : 'thin'

  return {
    verdict,
    numbers: total,
    labeled,
    unlabeledCount: unlabeled.length,
    unlabeled: unlabeled.slice(0, 20),
    rule: 'Mỗi con số phải nằm trong câu có [ĐO] (đã đo), [NGUỒN: tên + năm], hoặc [GIẢ ĐỊNH] (ghi biên sai).',
  }
}

/**
 * Gắn nhãn hàng loạt cho các con số chưa có nhãn — chỉ dùng khi người dùng xác
 * nhận chúng là giả định mô hình.
 * @param {string} text - văn bản.
 * @param {string} label - nhãn chèn, mặc định [GIẢ ĐỊNH].
 * @returns {string} bản đã chèn nhãn trước con số đầu tiên của câu thiếu nhãn.
 */
export function labelize(text, label = '[GIẢ ĐỊNH]') {
  const report = claims(text)
  let out = String(text ?? '')
  for (const item of report.unlabeled) {
    if (!out.includes(item.sentence)) continue
    out = out.replace(item.sentence, `${label} ${item.sentence}`)
  }
  return out
}

function clip(text) {
  const clean = String(text).replace(/\s+/g, ' ').trim()
  return clean.length > 160 ? `${clean.slice(0, 157)}...` : clean
}
