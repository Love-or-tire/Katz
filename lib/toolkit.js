/**
 * Bộ công cụ theo ngành + kỹ năng đọc tài liệu.
 *
 * - `toolkitFor(nghề)` trả phần mềm/hệ thống, phương pháp, công thức, checklist,
 *   mẫu bàn giao và cách đọc tài liệu đặc thù của ngành đó.
 * - `applyPlan(nghề, việc)` ghép khung canvas với bộ công cụ thành kế hoạch làm.
 * - `readDocument(text)` bóc một văn bản dài thành: bên liên quan, nghĩa vụ,
 *   mốc thời hạn, số liệu, căn cứ, rủi ro, việc cần làm — để "đọc" chứ không
 *   chỉ tóm tắt chung chung.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { findCanvas, canvases } from './canvas.js'
import { officialDir } from './official.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const FILE = path.join(here, '..', 'knowledge', 'toolkits.json')

let cache
/** @returns {object} nội dung toolkits.json. */
export function toolkits() {
  if (cache === undefined) cache = JSON.parse(fs.readFileSync(FILE, 'utf8'))
  return cache
}

/** Danh mục gọn cho prompt: family → các mục có trong bộ công cụ. */
export function toolkitIndex() {
  const data = toolkits()
  return Object.entries(data.families)
    .map(([family, kit]) => {
      const label = canvases().families[family]?.label ?? family
      return `- ${label}: ${kit.software.length} phần mềm · ${kit.methods.length} phương pháp · ${kit.formulas.length} công thức · ${kit.checklist.length} mục kiểm`
    })
    .join('\n')
}

/**
 * Tra bộ công cụ của một nghề.
 * @param {string} industry - tên nghề / lĩnh vực.
 * @returns {object|undefined} canvas + toolkit + tool riêng của nghề.
 */
export function toolkitFor(industry) {
  const canvas = findCanvas(industry)
  if (canvas === undefined) return undefined
  const data = toolkits()
  const kit = data.families[canvas.family]
  const jobId = canvases().professions.find(job => job.name === canvas.profession)?.id
  const specificTools = (jobId !== undefined ? data.professionTools[jobId] : undefined) ?? []
  return {
    matched: canvas.matched,
    profession: canvas.profession,
    family: canvas.family,
    familyLabel: canvases().families[canvas.family]?.label ?? canvas.family,
    frame: canvas.frame,
    standard: canvas.standard,
    deliverables: canvas.deliverables,
    metric: canvas.specific?.metric,
    trap: canvas.specific?.trap,
    software: kit?.software ?? [],
    methods: kit?.methods ?? [],
    formulas: kit?.formulas ?? [],
    checklist: kit?.checklist ?? [],
    template: kit?.template ?? '',
    reading: kit?.reading ?? [],
    specificTools,
    howToUse: 'Gọi katz_apply để biến bộ này thành kế hoạch làm; đọc chuỗi "reading" trước khi xử lý tài liệu của ngành.',
  }
}

/** Gợi ý việc làm theo khung của ngành, dùng tên bước thật của ngành. */
const STEP_HINTS = {
  'it-software': 'chốt yêu cầu đo được → thiết kế luồng + lỗi → code + test → đo p95 → phát hành có rollback',
  health: 'hỏi bệnh + dấu sinh tồn → chẩn đoán phân biệt → xử trí theo bậc → hẹn khám lại',
  education: 'viết mục tiêu Bloom → chọn hoạt động vừa thời lượng → kiểm tra giữa bài → bài tập phân hoá',
  finance: 'lập giả định → dựng dòng tiền 3 kịch bản → tính NPV/IRR/hoà vốn → kết luận kèm điểm gãy',
  'marketing-sales': 'chốt tệp + nỗi đau → 3 thông điệp → chọn kênh + ngân sách → KPI và ngưỡng dừng',
  construction: 'bóc khối lượng → chọn vật liệu + hệ số an toàn → trình tự thi công → mốc nghiệm thu',
  design: 'job story → luồng → 5 trạng thái → wireframe mô tả → checklist khả dụng',
  legal: 'xác định văn bản còn hiệu lực → IRAC → bảng rủi ro đối ứng → điều khoản + chế tài',
  'public-admin': 'kiểm thẩm quyền → checklist thành phần hồ sơ → mốc thời hạn → biên nhận + hẹn trả',
  media: 'xác định độc giả + giọng → dàn ý 3 hồi → kiểm chứng 2 nguồn → biên tập cắt câu thừa',
  hospitality: 'lịch trình theo giờ → chi phí/khách → kiểm an toàn thực phẩm → phương án dự phòng',
  transport: 'lộ trình thực tế → tải + nhiên liệu → giờ lái/nghỉ → chi phí chuyến + dự phòng',
  agriculture: 'lịch vụ theo giai đoạn → liều + thời gian cách ly → nước/đất → nhật ký truy xuất',
  research: 'giả thuyết + biến → cỡ mẫu → quy trình + đối chứng → phân tích + khoảng tin cậy',
  'hr-pm': 'JD + rubric → phễu tuyển → WBS + đường găng → rủi ro + báo cáo mốc',
  'supply-chain': 'tuyến + incoterm → lead time từng chặng → mức tồn (ROP/EOQ) → bộ chứng từ',
}

/**
 * Ghép khung + bộ công cụ thành kế hoạch làm cụ thể.
 * @param {string} industry - nghề/lĩnh vực.
 * @param {string} task - việc cần làm (có thể rỗng).
 * @returns {object} kế hoạch gồm bước, checklist, mẫu bàn giao, cách kiểm.
 */
export function applyPlan(industry, task = '') {
  const kit = toolkitFor(industry)
  if (kit === undefined) return { found: false, industry, hint: 'Không khớp nghề nào trong danh mục; chọn lĩnh vực gần nhất.' }
  const steps = kit.frame.map((field, index) => ({
    step: index + 1,
    field,
    do: `Làm rõ "${field}" cho: ${task || '(việc MASTER nêu)'} — dùng công cụ/phương pháp của ngành, ghi số liệu thật hoặc nhãn [GIẢ ĐỊNH].`,
  }))
  return {
    found: true,
    task,
    profession: kit.profession,
    family: kit.family,
    standard: kit.standard,
    order: STEP_HINTS[kit.family] ?? kit.frame.join(' → '),
    steps,
    useSoftware: kit.software.slice(0, 4),
    useSpecificTools: kit.specificTools,
    formulas: kit.formulas,
    mustCheck: kit.checklist,
    deliverable: kit.template,
    metric: kit.metric,
    trap: kit.trap,
    readingFirst: kit.reading,
  }
}

/* ─────────────────────────── kỹ năng đọc ─────────────────────────── */

const PATTERNS = {
  obligations: /(phải|không được|có trách nhiệm|bắt buộc|cấm |chịu trách nhiệm|đảm bảo rằng|yêu cầu)\b/i,
  deadlines: /(trong vòng\s*\d+|trước ngày|chậm nhất|hạn chót|hiệu lực (từ|kể từ)|thời hạn\s*\d+|đến hết ngày)/i,
  references: /(điều\s*\d+|khoản\s*\d+|nghị định|thông tư|quyết định\s*\d|luật |tiêu chuẩn|QCVN|TCVN|ISO\s*\d|quy chế)/i,
  risks: /(phạt|vi phạm|chấm dứt|bồi thường|tranh chấp|rủi ro|truy cứu|kỷ luật|thu hồi)/i,
  parties: /(bên [a-d]\b|cơ quan|người lao động|người sử dụng lao động|công ty|trường|ngân hàng|khách hàng|nhà cung cấp)/i,
  money: /(\d[\d.,]*\s*(đồng|vnd|usd|triệu|tỷ|nghìn))/i,
}

function sentencesOf(text) {
  return String(text ?? '')
    .replace(/\r/g, '')
    .split(/(?<=[.!?…;:])\s+|\n+/)
    .map(s => s.trim())
    .filter(s => s.length >= 12)
}

/**
 * Đọc một văn bản theo cấu trúc nghiệp vụ (không tóm tắt chung).
 * @param {object} input - { text, sourceId, max }.
 * @returns {object} các nhóm trích xuất + việc cần làm + cảnh báo thiếu.
 */
export function readDocument(input = {}) {
  let text = String(input.text ?? '')
  let origin = 'inline'
  if (text.trim().length === 0 && typeof input.sourceId === 'string' && input.sourceId.length > 0) {
    const dir = input.officialDir
    const candidate = input.sourceId.startsWith('school:')
      ? path.join(dir, 'school', `${input.sourceId.slice(7)}.txt`)
      : path.join(dir, `${input.sourceId}.txt`)
    try {
      text = fs.readFileSync(candidate, 'utf8')
      origin = input.sourceId
    } catch {
      return { ok: false, error: 'source-not-found', sourceId: input.sourceId, dir }
    }
  }
  if (text.trim().length === 0) return { ok: false, error: 'empty' }

  const max = Number.isFinite(input.max) ? Math.max(3, input.max) : 12
  const sentences = sentencesOf(text)
  const groups = {}
  for (const [name, re] of Object.entries(PATTERNS)) {
    const seen = new Set()
    const hits = []
    for (const sentence of sentences) {
      if (!re.test(sentence)) continue
      const key = sentence.slice(0, 80).toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      hits.push(sentence.length > 220 ? `${sentence.slice(0, 217)}...` : sentence)
      if (hits.length >= max) break
    }
    groups[name] = hits
  }

  const numbers = [...new Set((text.match(/\d[\d.,]*\s*(%|‰|ngày|giờ|tháng|năm|đồng|vnd|usd|triệu|tỷ|kg|mm|m2|m3)?/gi) ?? []).map(s => s.trim()))].slice(0, 25)

  const todos = []
  for (const sentence of groups.obligations.slice(0, 6)) todos.push(`Kiểm: ${sentence.slice(0, 140)}`)
  for (const sentence of groups.deadlines.slice(0, 4)) todos.push(`Đưa vào lịch: ${sentence.slice(0, 140)}`)

  const gaps = []
  if (groups.obligations.length === 0) gaps.push('Không thấy câu nghĩa vụ (phải/không được) — có thể đây không phải văn bản quy định/hợp đồng.')
  if (groups.deadlines.length === 0) gaps.push('Không thấy mốc thời hạn — nếu là hợp đồng thì cần bổ sung điều khoản thời hạn.')
  if (groups.references.length === 0) gaps.push('Không thấy căn cứ/tiêu chuẩn dẫn chiếu — khó kiểm hiệu lực.')
  if (numbers.length === 0) gaps.push('Không có số liệu nào — kết luận phải tránh mọi con số.')

  return {
    ok: true,
    origin,
    chars: text.length,
    sentences: sentences.length,
    groups,
    numbers,
    todos,
    gaps,
    readingNote: 'Đọc theo thứ tự: bên liên quan → nghĩa vụ → mốc thời hạn → căn cứ → rủi ro. Chỉ kết luận sau khi đã đối chiếu căn cứ với hiệu lực văn bản.',
  }
}
