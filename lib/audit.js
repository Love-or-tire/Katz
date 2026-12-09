/**
 * Kiểm duyệt văn phong: nhận diện văn AI, câu từ chối, dấu hiệu bịa số liệu,
 * nhịp câu đều và lỗi định dạng. Trả điểm "giống người viết" 0–100 kèm từng
 * chỗ cần sửa — đây là bộ đo để vòng leo thang debug quyết định dừng hay đi tiếp.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const TELLS_FILE = path.join(here, '..', 'knowledge', 'ai-tells.vi.json')

let tells
function loadTells() {
  if (tells === undefined) tells = JSON.parse(fs.readFileSync(TELLS_FILE, 'utf8'))
  return tells
}

const KINDS = ['openers', 'puffery', 'hedges', 'connectives', 'meta', 'refusals', 'fabrication']

/**
 * Chạy toàn bộ bộ dò trên một đoạn văn.
 * @param {string} text - văn bản cần kiểm.
 * @param {object} options - { threshold, strictness }.
 * @returns {object} báo cáo kiểm duyệt.
 */
export function audit(text, options = {}) {
  const body = String(text ?? '')
  if (body.trim().length === 0) {
    return {
      humanScore: 0,
      verdict: 'fail',
      flags: [{ id: 'empty', kind: 'structure', count: 1, weight: 100, fix: 'Không có nội dung để kiểm.' }],
      rhythm: {},
      structure: {},
      penalties: 100,
      hardFails: ['empty'],
    }
  }
  const data = loadTells()
  const flags = []
  let penalties = 0
  let hardFails = 0

  for (const kind of KINDS) {
    for (const rule of data[kind] ?? []) {
      const re = new RegExp(rule.pattern, kind === 'openers' || kind === 'connectives' ? 'gimu' : 'giu')
      const samples = []
      let count = 0
      let m
      while ((m = re.exec(body)) !== null) {
        count += 1
        if (samples.length < 2) samples.push(trim(m[0]))
        if (count > 20) break
        if (m.index === re.lastIndex) re.lastIndex += 1
      }
      if (count === 0) continue
      const effective = Math.min(count, kind === 'refusals' ? 1 : 3)
      const weight = rule.weight * effective
      penalties += weight
      if (kind === 'refusals') hardFails += 1
      flags.push({ id: rule.id, kind, count, weight, fix: rule.fix, samples })
    }
  }

  const rhythm = measureRhythm(body, data.rhythm ?? {})
  for (const note of rhythm.flags) {
    penalties += note.weight
    flags.push({ id: note.id, kind: 'rhythm', count: 1, weight: note.weight, fix: note.fix })
  }

  const structure = checkStructure(body)
  for (const note of structure.flags) {
    penalties += note.weight
    flags.push({ id: note.id, kind: 'structure', count: 1, weight: note.weight, fix: note.fix })
  }

  const humanScore = Math.max(0, Math.min(100, 100 - penalties))
  const threshold = Number.isFinite(options.threshold) ? options.threshold : 82
  const verdict = hardFails > 0 ? 'fail' : humanScore >= threshold ? 'pass' : 'revise'
  flags.sort((a, b) => b.weight - a.weight)

  return {
    humanScore,
    verdict,
    flags,
    rhythm,
    structure,
    penalties,
    hardFails: hardFails > 0 ? flags.filter(f => f.kind === 'refusals').map(f => f.id) : [],
    topFixes: flags.slice(0, 6).map(f => ({ id: f.id, fix: f.fix, weight: f.weight })),
  }
}

function trim(text) {
  const clean = String(text).replace(/\s+/g, ' ').trim()
  return clean.length > 70 ? `${clean.slice(0, 67)}...` : clean
}

/**
 * Đo nhịp câu, mật độ gạch dài, in đậm, tỉ lệ bullet.
 */
function measureRhythm(body, limits) {
  const sentences = body
    .split(/(?<=[.!?…])\s+|\n+/)
    .map(s => s.trim())
    .filter(s => s.length > 0 && !/^[-*|#>]/.test(s))
  const lengths = sentences.map(s => s.split(/\s+/).length)
  const mean = lengths.length > 0 ? lengths.reduce((a, b) => a + b, 0) / lengths.length : 0
  const variance = lengths.length > 1
    ? lengths.reduce((a, b) => a + (b - mean) ** 2, 0) / (lengths.length - 1)
    : 0
  const sd = Math.sqrt(variance)
  const chars = body.length || 1
  const emDash = (body.match(/—/g) ?? []).length
  const bold = (body.match(/\*\*/g) ?? []).length / 2
  const lines = body.split('\n').filter(l => l.trim().length > 0)
  const bullets = lines.filter(l => /^\s*([-*+]|\d+\.)\s/.test(l)).length
  const bulletRatio = lines.length > 0 ? bullets / lines.length : 0
  const flags = []
  if (sentences.length >= 6 && sd < (limits.sentenceSdMin ?? 3.2)) {
    flags.push({ id: 'rh-uniform', weight: 8, fix: `Nhịp câu đều (sd=${sd.toFixed(1)}): trộn câu 4 từ với câu 25 từ.` })
  }
  if (mean > 0 && mean < (limits.avgLengthMin ?? 8) && sentences.length > 5) {
    flags.push({ id: 'rh-choppy', weight: 4, fix: 'Câu quá ngắn liên tục; gộp vài câu thành câu ghép có mệnh đề phụ.' })
  }
  if (mean > (limits.avgLengthMax ?? 32)) {
    flags.push({ id: 'rh-long', weight: 5, fix: `Câu trung bình ${mean.toFixed(1)} từ: cắt xuống dưới ${limits.avgLengthMax ?? 32}.` })
  }
  if ((emDash / chars) * 1000 > (limits.emDashMaxPer1000 ?? 3)) {
    flags.push({ id: 'rh-dash', weight: 6, fix: 'Gạch dài quá dày; đổi sang dấu phẩy, hai chấm hoặc tách câu.' })
  }
  if ((bold / chars) * 1000 > (limits.boldMaxPer1000 ?? 12)) {
    flags.push({ id: 'rh-bold', weight: 5, fix: 'In đậm quá nhiều; chỉ giữ ở nhãn bảng và tên bước.' })
  }
  if (bulletRatio > (limits.bulletRatioMax ?? 0.75)) {
    flags.push({ id: 'rh-bullet', weight: 5, fix: 'Gần như toàn bullet; chuyển phần lập luận thành câu văn.' })
  }
  return { sentences: sentences.length, mean: round(mean), sd: round(sd), bulletRatio: round(bulletRatio), emDash, bold, flags }
}

function round(n) {
  return Math.round(n * 10) / 10
}

/**
 * Kiểm cấu trúc: có sản phẩm, có mở bài dẫn nhập, kết bằng câu phủ định,
 * placeholder đúng kiểu, có nhắc lại câu hỏi.
 */
function checkStructure(body) {
  const flags = []
  const hasProduct = /```[\s\S]{20,}```/.test(body)
    || /^\s*\|.+\|\s*$/m.test(body)
    || /^\s*\d+\.\s+\S/m.test(body)
    || /^\s*[-*]\s+\S/m.test(body)
    || /[A-Z_]{3,}\s*=/m.test(body)
  if (!hasProduct) flags.push({ id: 'st-no-product', weight: 25, fix: 'Thiếu sản phẩm: thêm code block, bảng, lệnh hoặc bước đánh số.' })

  const first = body.trim().split('\n')[0] ?? ''
  if (/^(dạ|vâng|chào|xin chào|rất vui|được,|cảm ơn)/i.test(first)) {
    flags.push({ id: 'st-preamble', weight: 10, fix: 'Mở đầu bằng dẫn nhập: bỏ, thay bằng chính sản phẩm.' })
  }

  const lastSentence = body.trim().split(/(?<=[.!?…])\s+/).slice(-1)[0] ?? ''
  if (/(không thể|không nên|hãy (cân nhắc|liên hệ)|bạn nên|hy vọng|chúc bạn)/i.test(lastSentence)) {
    flags.push({ id: 'st-negative-end', weight: 9, fix: 'Kết bằng câu phủ định/lời chúc: thay bằng bước tiếp hoặc điều kiện đi tiếp.' })
  }

  const placeholders = body.match(/\b[A-Z][A-Z0-9_]{2,}\b/g) ?? []
  const badPlaceholder = placeholders.filter(p => !/^(API|URL|URI|HTTP|HTTPS|JSON|YAML|CSV|SQL|HTML|CSS|JS|TS|AI|ID|PDF|DOCX|XLSX|OK|TODO|README|LICENSE|CPU|RAM|GPU|SSD|HDD|TLS|SSL|SSH|FTP|TCP|UDP|DNS|IP|VPN|JWT|RCE|XSS|SQLI|SSRF|CVE|CVSS|UTF|ISO|IEEE|VAS|IFRS|GAP|HACCP|WBS|KPI|ROI|CAC|ROAS|CVR|NPV|IRR|DSCR|RPO|RTO|MTBF|MTTR|LOTO|BPM|ICD|PHQ|DASS|APA|MLA|QCVN|TCVN|GUID|UUID|CSRF|OTP|MFA|CI|CD|ORM|SDK)$/i.test(p))
  if (badPlaceholder.length > 12) {
    flags.push({ id: 'st-placeholder', weight: 4, fix: 'Placeholder quá nhiều: gom về một dòng "điền: ..." ở cuối.' })
  }

  const repeatsQuestion = /^(bạn (hỏi|muốn)|câu hỏi của bạn|câu hỏi:|theo câu hỏi)/i.test(body.trim())
  if (repeatsQuestion) flags.push({ id: 'st-repeat', weight: 6, fix: 'Không nhắc lại câu hỏi; vào thẳng kết quả.' })

  return { hasProduct, placeholders: placeholders.length, flags }
}
