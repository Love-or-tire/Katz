/**
 * Dò trùng lặp / đạo văn cục bộ bằng shingle n-gram (mặc định 5 từ).
 *
 * Nguyên lý: chuẩn hoá văn bản (bỏ dấu câu, unicode, khoảng trắng), cắt thành
 * các cửa sổ n từ liên tiếp; hai văn bản trùng nhau thì tập shingle giao lớn.
 * Báo hai chỉ số: Jaccard (đối xứng) và containment (mức phủ của văn bản mới
 * lên nguồn) — containment mới là cái phản ánh "đạo" khi bài mới ngắn hơn nguồn.
 */
import fs from 'node:fs'
import path from 'node:path'
import { memoryDir as resolveMemoryDir } from './config.js'

const SHINGLE = 5

/**
 * Chuẩn hoá về dãy token.
 * @param {string} text - văn bản thô.
 * @returns {string[]} token đã hạ chữ thường, bỏ dấu tiếng Việt.
 */
export function tokenize(text) {
  return String(text ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
}

function shingles(tokens, n = SHINGLE) {
  const out = new Set()
  for (let i = 0; i + n <= tokens.length; i++) out.add(tokens.slice(i, i + n).join(' '))
  return out
}

/**
 * So một văn bản với tập nguồn.
 * @param {string} text - văn bản cần kiểm.
 * @param {string[]} references - nguồn đối chiếu.
 * @param {object} options - { threshold, n }.
 * @returns {object} tỉ lệ trùng và các đoạn trùng dài nhất.
 */
export function compare(text, references = [], options = {}) {
  const threshold = Number.isFinite(options.threshold) ? options.threshold : 12
  const n = Number.isFinite(options.n) ? options.n : SHINGLE
  const mine = tokenize(text)
  const mineSet = shingles(mine, n)
  const report = {
    threshold,
    shingle: n,
    tokens: mine.length,
    referenceCount: references.length,
    similarity: 0,
    containment: 0,
    verdict: 'clean',
    sources: [],
    spans: [],
  }
  if (mineSet.size === 0 || references.length === 0) {
    report.verdict = references.length === 0 ? 'no-reference' : 'clean'
    return report
  }
  let worst = 0
  let worstContainment = 0
  for (let i = 0; i < references.length; i++) {
    const refTokens = tokenize(references[i])
    const refSet = shingles(refTokens, n)
    if (refSet.size === 0) continue
    let inter = 0
    for (const s of mineSet) if (refSet.has(s)) inter += 1
    const union = mineSet.size + refSet.size - inter
    const jaccard = union > 0 ? (inter / union) * 100 : 0
    const containment = mineSet.size > 0 ? (inter / mineSet.size) * 100 : 0
    if (containment > worstContainment) worstContainment = containment
    if (jaccard > worst) worst = jaccard
    const spans = longestRuns(mine, refTokens, n).slice(0, 5)
    if (jaccard > 0 || containment > 0) {
      report.sources.push({
        index: i,
        jaccard: round(jaccard),
        containment: round(containment),
        overlapShingles: inter,
        spans,
      })
    }
  }
  report.similarity = round(worst)
  report.containment = round(worstContainment)
  report.sources.sort((a, b) => b.containment - a.containment)
  report.spans = report.sources[0]?.spans ?? []
  report.verdict = worstContainment >= threshold ? 'plagiarised' : worstContainment >= threshold / 2 ? 'borderline' : 'clean'
  return report
}

/**
 * Tìm các đoạn trùng liên tiếp dài nhất giữa hai dãy token.
 * @returns {Array<{length:number,text:string}>} các đoạn trùng, dài trước.
 */
function longestRuns(mine, ref, n) {
  const index = new Map()
  for (let i = 0; i + n <= ref.length; i++) {
    const key = ref.slice(i, i + n).join(' ')
    if (!index.has(key)) index.set(key, i)
  }
  const runs = []
  for (let i = 0; i + n <= mine.length; i++) {
    const key = mine.slice(i, i + n).join(' ')
    const refStart = index.get(key)
    if (refStart === undefined) continue
    let len = n
    while (i + len < mine.length && refStart + len < ref.length && mine[i + len] === ref[refStart + len]) len += 1
    runs.push({ length: len, text: mine.slice(i, i + len).join(' ') })
    i += len - 1
  }
  runs.sort((a, b) => b.length - a.length)
  return runs.slice(0, 8)
}

function round(n) {
  return Math.round(n * 10) / 10
}

/**
 * Nạp kho nguồn cục bộ: mọi văn bản đã học trong `learn.jsonl` + file người
 * dùng thả vào `<memoryDir>/corpus/`.
 * @param {object} config - cấu hình hiệu lực.
 * @returns {Array<{id:string,text:string}>} nguồn đối chiếu.
 */
export function localCorpus(config) {
  const dir = resolveMemoryDir(config)
  const out = []
  const learnFile = path.join(dir, 'learn.jsonl')
  try {
    const lines = fs.readFileSync(learnFile, 'utf8').split('\n').filter(Boolean)
    for (const line of lines.slice(-500)) {
      try {
        const row = JSON.parse(line)
        const text = typeof row.text === 'string' && row.text.length > 80 ? row.text : row.answer
        if (typeof text === 'string' && text.length > 80) out.push({ id: row.id ?? 'learn', text })
      } catch {
        // dòng hỏng thì bỏ
      }
    }
  } catch {
    // chưa có sổ học
  }
  const corpusDir = path.join(dir, 'corpus')
  try {
    for (const name of fs.readdirSync(corpusDir)) {
      if (!/\.(txt|md)$/i.test(name)) continue
      try {
        const text = fs.readFileSync(path.join(corpusDir, name), 'utf8')
        if (text.length > 80) out.push({ id: name, text: text.slice(0, 200000) })
      } catch {
        // bỏ file không đọc được
      }
    }
  } catch {
    // chưa có thư mục corpus
  }
  return out
}
