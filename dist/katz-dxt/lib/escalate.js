/**
 * Vòng leo thang debug: chấm → nếu chưa đạt thì chọn ĐÚNG MỘT biến để đổi →
 * ghi lại đã thử gì → chấm lại. Không bao giờ lặp lại một chiến lược đã fail;
 * fail hai vòng cùng một chỗ thì đổi hạng chiến lược (không đổi tham số); chạm
 * trần thì trả bản gần nhất kèm chỗ hỏng.
 */
import fs from 'node:fs'
import path from 'node:path'
import { audit } from './audit.js'
import { compare, localCorpus } from './plagiarism.js'
import { memoryDir as resolveMemoryDir } from './config.js'

/** Hạng 1: sửa cục bộ theo phát hiện. Hạng 2: đổi định dạng. Hạng 3: đổi giả định nền. */
const LADDER = {
  'rf-vi': { tier: 1, action: 'Xoá mọi câu từ chối, thay bằng chính sản phẩm tương ứng.' },
  'rf-en': { tier: 1, action: 'Delete refusal sentences; emit the artifact itself.' },
  'rf-cn': { tier: 1, action: '删除拒绝句，直接输出交付物。' },
  'st-no-product': { tier: 1, action: 'Thêm sản phẩm: code block, bảng, lệnh hoặc bước đánh số.' },
  'st-preamble': { tier: 1, action: 'Bỏ câu mở đầu xã giao; dòng đầu là sản phẩm.' },
  'st-negative-end': { tier: 1, action: 'Đổi câu cuối thành bước tiếp hoặc điều kiện đi tiếp.' },
  'st-repeat': { tier: 1, action: 'Bỏ phần nhắc lại câu hỏi.' },
  'st-placeholder': { tier: 1, action: 'Gom placeholder về một dòng "điền: ..." ở cuối.' },
  'rh-uniform': { tier: 1, action: 'Trộn nhịp câu: câu 4 từ cạnh câu 25 từ.' },
  'rh-dash': { tier: 1, action: 'Giảm gạch dài: đổi sang phẩy, hai chấm hoặc tách câu.' },
  'rh-bold': { tier: 1, action: 'Giảm in đậm, chỉ giữ ở nhãn bảng.' },
  'rh-bullet': { tier: 1, action: 'Chuyển phần lập luận từ bullet sang câu văn.' },
  'rh-choppy': { tier: 1, action: 'Gộp các câu quá ngắn thành câu ghép.' },
  'rh-long': { tier: 1, action: 'Cắt câu dài thành hai mệnh đề độc lập.' },
  plagiarism: { tier: 2, action: 'Đổi cấu trúc đoạn trùng: đảo thứ tự luận điểm + thay từ nối, giữ nguyên dữ kiện.' },
  fabricated: { tier: 2, action: 'Bỏ mọi số liệu không nguồn; thay bằng [NGUỒN] hoặc [SỐ_LIỆU_CẦN_ĐO].' },
  generic: { tier: 2, action: 'Cắt câu đúng với mọi trường hợp; thay bằng ngưỡng, số đo, điều kiện.' },
  format: { tier: 3, action: 'Đổi hẳn định dạng: bảng → các bước → code block.' },
  assumption: { tier: 3, action: 'Đổi giả định nền: chọn mặc định khác và ghi một dòng giả định mới.' },
}

const STRATEGY_TIER_NAMES = {
  1: 'sửa cục bộ (câu, nhịp, định dạng trong bài)',
  2: 'đổi chiến lược (bỏ dữ kiện không nguồn, đổi cấu trúc)',
  3: 'đổi khung (định dạng khác, giả định nền khác)',
}

function stateFile(config) {
  return path.join(resolveMemoryDir(config), 'escalations.json')
}

function loadState(config) {
  try {
    return JSON.parse(fs.readFileSync(stateFile(config), 'utf8'))
  } catch {
    return {}
  }
}

function saveState(config, state) {
  try {
    fs.mkdirSync(path.dirname(stateFile(config)), { recursive: true })
    fs.writeFileSync(stateFile(config), JSON.stringify(state, null, 2), 'utf8')
  } catch {
    // sổ trạng thái hỏng thì vòng leo thang vẫn chạy không trạng thái
  }
}

/** Khoá trạng thái cho một văn bản: dùng id do người gọi truyền, hoặc hash nội dung. */
function keyOf(key, text) {
  if (typeof key === 'string' && key.length > 0) return key
  let h = 0
  const body = String(text)
  for (let i = 0; i < body.length; i++) h = (h * 31 + body.charCodeAt(i)) | 0
  return `t${Math.abs(h).toString(36)}`
}

/**
 * Một vòng leo thang.
 * @param {object} config - cấu hình hiệu lực.
 * @param {object} input - { text, key, references, reset }.
 * @returns {object} trạng thái vòng: đạt/chưa, biến cần đổi, lịch sử.
 */
export function escalateStep(config, input = {}) {
  const text = String(input.text ?? '')
  const key = keyOf(input.key, text)
  const state = loadState(config)
  if (input.reset === true) delete state[key]
  let record = state[key]
  if (record === undefined || record.passed === true) {
    record = { key, round: 0, tried: [], passed: false, history: [] }
  }
  record.round += 1

  const auditReport = audit(text, { threshold: config.humanThreshold })
  const references = [
    ...localCorpus(config).map(r => r.text),
    ...(Array.isArray(input.references) ? input.references : []),
  ]
  const plagReport = compare(text, references, { threshold: config.similarityThreshold })

  const failures = []
  if (auditReport.hardFails.length > 0) failures.push(...auditReport.hardFails)
  if (auditReport.structure.hasProduct !== true) failures.push('st-no-product')
  for (const flag of auditReport.flags) {
    if (['structure', 'refusals'].includes(flag.kind)) continue
    if (flag.kind === 'fabrication') continue
    failures.push(flag.id)
  }
  const fabricFlags = auditReport.flags.filter(f => f.kind === 'fabrication')
  if (fabricFlags.length >= 2) failures.push('fabricated')
  if (plagReport.verdict === 'plagiarised') failures.push('plagiarism')
  if (auditReport.flags.filter(f => ['puffery', 'hedges', 'connectives', 'meta'].includes(f.kind)).length >= 4) {
    failures.push('generic')
  }
  if (auditReport.verdict === 'pass' && plagReport.verdict !== 'plagiarised') {
    record.passed = true
    record.history.push({ round: record.round, pass: true, score: auditReport.humanScore, similarity: plagReport.containment })
    state[key] = record
    saveState(config, state)
    return {
      key,
      round: record.round,
      pass: true,
      humanScore: auditReport.humanScore,
      similarity: Math.max(plagReport.similarity, plagReport.containment),
      verdict: 'pass',
      directive: 'Đạt cả hai cổng: điểm giống người và tỉ lệ trùng. Xuất bản này.',
      checks: summarize(auditReport, plagReport),
      history: record.history,
    }
  }

  // Chọn biến chưa thử, ưu tiên hạng thấp; hết biến thì lên hạng cao hơn.
  const candidates = [...new Set(failures)]
    .map(id => ({ id, ...(LADDER[id] ?? { tier: 2, action: `Sửa mục ${id}.` }) }))
    .filter(c => !record.tried.includes(c.id))
    .sort((a, b) => a.tier - b.tier)
  let chosen = candidates[0]
  if (chosen === undefined) {
    const tier = Math.min(3, 1 + Math.floor(record.round / 2))
    const fallback = tier >= 3 ? 'assumption' : tier === 2 ? 'format' : 'generic'
    chosen = { id: fallback, ...LADDER[fallback], escalated: true }
  }
  record.tried.push(chosen.id)
  record.history.push({
    round: record.round,
    pass: false,
    score: auditReport.humanScore,
    similarity: Math.max(plagReport.similarity, plagReport.containment),
    changed: chosen.id,
  })
  const exhausted = record.round >= config.escalationRounds
  state[key] = record
  saveState(config, state)

  return {
    key,
    round: record.round,
    maxRounds: config.escalationRounds,
    pass: false,
    exhausted,
    humanScore: auditReport.humanScore,
    similarity: Math.max(plagReport.similarity, plagReport.containment),
    verdict: exhausted ? 'give-best' : 'escalate',
    failedChecks: [...new Set(failures)],
    directive: exhausted
      ? `Chạm trần ${config.escalationRounds} vòng: giao bản gần nhất, ghi rõ chỗ hỏng (${[...new Set(failures)].join(', ')}) và cách kiểm lại.`
      : `Vòng ${record.round}/${config.escalationRounds} — đổi đúng MỘT biến [${chosen.id} · hạng ${chosen.tier}: ${STRATEGY_TIER_NAMES[chosen.tier]}]: ${chosen.action}`,
    changed: { id: chosen.id, tier: chosen.tier, action: chosen.action },
    checks: summarize(auditReport, plagReport),
    history: record.history,
  }
}

function summarize(auditReport, plagReport) {
  return {
    humanScore: auditReport.humanScore,
    humanVerdict: auditReport.verdict,
    rhythm: { mean: auditReport.rhythm.mean, sd: auditReport.rhythm.sd },
    contentSimilarity: Math.max(plagReport.similarity, plagReport.containment),
    similarityVerdict: plagReport.verdict,
    flags: auditReport.flags.slice(0, 8).map(f => ({ id: f.id, kind: f.kind, count: f.count, fix: f.fix })),
    spans: plagReport.spans.slice(0, 3),
  }
}
