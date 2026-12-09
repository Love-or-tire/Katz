/**
 * Năng lực phần mềm chuyên ngành + quy trình đọc kết quả.
 *
 * - `softwareFor(truy vấn)` trả thẻ năng lực của phần mềm: dùng để làm gì, phải
 *   đọc gì trên màn hình, đơn vị, lỗi thường gặp, cách yêu cầu AI hỗ trợ.
 * - `readoutFor(truy vấn)` trả quy trình đọc chuẩn của một loại kết quả
 *   (X-quang ngực, CT, ECG, bảng xét nghiệm, bản vẽ, timeline, log…).
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loose } from './canvas.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const FILE = path.join(here, '..', 'knowledge', 'competence.json')

let cache
/** @returns {object} nội dung competence.json. */
export function competence() {
  if (cache === undefined) cache = JSON.parse(fs.readFileSync(FILE, 'utf8'))
  return cache
}

/** Từ dừng: tránh khớp rác khi tra bằng câu mô tả. */
const STOPWORDS = new Set([
  'khong', 'ton', 'tai', 'phai', 'duoc', 'trong', 'ngoai', 'cach', 'cho', 'voi', 'cua', 'nhu',
  'the', 'nao', 'gi', 'lam', 'hay', 'thi', 'ma', 'nay', 'do', 'khi', 'de', 'ra', 'vao', 'sau',
  'truoc', 'cung', 'rat', 'hon', 'nhat', 'phan', 'mem', 'nghe', 'viec', 'len',
])

/** Chỉ số gọn cho prompt: domain → phần mềm + readout có sẵn. */
export function competenceIndex() {
  const data = competence()
  return Object.entries(data.domains)
    .map(([id, domain]) => `- ${domain.label} (${id}): ${domain.software.map(s => s.name.split(' (')[0]).join(', ')} · đọc: ${domain.readouts.join(', ')}`)
    .join('\n')
}

/** Danh sách phẳng mọi phần mềm kèm domain. */
function flatSoftware() {
  const data = competence()
  const rows = []
  for (const [domainId, domain] of Object.entries(data.domains)) {
    for (const software of domain.software) rows.push({ domainId, domainLabel: domain.label, ...software })
  }
  return rows
}

/**
 * Tra năng lực phần mềm.
 * @param {string} query - tên phần mềm, việc cần làm, hoặc domain.
 * @returns {object} thẻ năng lực (hoặc danh mục khi không khớp).
 */
export function softwareFor(query) {
  const needle = loose(query).trim()
  const data = competence()
  const rows = flatSoftware()
  if (needle.length < 2) {
    return {
      query,
      domains: Object.entries(data.domains).map(([id, d]) => ({ id, label: d.label, count: d.software.length })),
      readouts: Object.entries(data.readouts).map(([id, r]) => ({ id, label: r.label })),
    }
  }
  const scored = rows.map(row => {
    const hay = loose(`${row.name} ${row.use} ${row.domainLabel} ${row.domainId}`)
    let score = 0
    if (loose(row.name) === needle) score = 100
    else if (loose(row.name).includes(needle) || needle.includes(loose(row.name))) score = 80
    else {
      const tokens = needle.split(/[^a-z0-9]+/).filter(t => t.length > 2 && !STOPWORDS.has(t))
      const hits = tokens.filter(t => hay.includes(t)).length
      // Một token lẻ quá dễ khớp rác; cần ít nhất hai token cùng trúng.
      score = hits >= 2 ? 30 + hits * 15 : 0
    }
    return { row, score }
  }).filter(entry => entry.score > 0).sort((a, b) => b.score - a.score)

  if (scored.length === 0) {
    const domain = Object.entries(data.domains).find(([id, d]) => loose(id).includes(needle) || loose(d.label).includes(needle))
    if (domain !== undefined) {
      const [id, d] = domain
      return { query, domain: id, label: d.label, software: d.software, readouts: d.readouts.map(rid => ({ id: rid, label: data.readouts[rid]?.label ?? rid })) }
    }
    // Không khớp tên phần mềm nhưng có thể khớp quy trình đọc ("đọc X-quang"): trả readout + phần mềm của lĩnh vực đó.
    const readout = readoutFor(needle)
    if (readout.found === true) {
      const owner = Object.entries(data.domains).find(([, d]) => d.readouts.includes(readout.id))
      const [id, d] = owner ?? []
      return {
        query,
        found: true,
        via: 'readout',
        readout: { id: readout.id, label: readout.label, steps: readout.sequence.length },
        domain: id,
        domainLabel: d?.label,
        software: d?.software ?? [],
      }
    }
    return { query, found: false, domains: Object.entries(data.domains).map(([id, d]) => ({ id, label: d.label })) }
  }

  const best = scored[0].row
  const domain = data.domains[best.domainId]
  return {
    query,
    found: true,
    domain: best.domainId,
    domainLabel: best.domainLabel,
    software: {
      name: best.name,
      use: best.use,
      mustRead: best.mustRead,
      units: best.units,
      mistakes: best.mistakes,
      ask: best.ask,
    },
    alsoInDomain: domain.software.filter(s => s.name !== best.name).map(s => s.name),
    readouts: domain.readouts.map(rid => ({ id: rid, label: data.readouts[rid]?.label ?? rid })),
  }
}

/**
 * Tra quy trình đọc một loại kết quả.
 * @param {string} query - id readout hoặc mô tả ("X-quang phổi", "ecg", "bản vẽ").
 * @returns {object} quy trình đọc.
 */
export function readoutFor(query) {
  const needle = loose(query).trim()
  const data = competence()
  const entries = Object.entries(data.readouts)
  if (needle.length < 2) {
    return { query, readouts: entries.map(([id, r]) => ({ id, label: r.label, steps: r.sequence.length })) }
  }
  const exact = entries.find(([id]) => loose(id) === needle)
  if (exact !== undefined) return { query, found: true, id: exact[0], ...exact[1] }
  const tokens = needle.split(/[^a-z0-9]+/).filter(t => t.length > 1 && !STOPWORDS.has(t))
  const minHits = tokens.length >= 2 ? 2 : 1
  const scored = entries.map(([id, readout]) => {
    const hay = loose([
      id,
      readout.label,
      ...(readout.prerequisites ?? []),
      ...(readout.sequence ?? []),
      ...(readout.report ?? []),
      ...(readout.redFlags ?? []),
    ].join(' '))
    const hits = tokens.filter(t => hay.includes(t)).length
    return { id, readout, score: hits }
  }).filter(entry => entry.score >= minHits && entry.score > 0).sort((a, b) => b.score - a.score)

  if (scored.length === 0) return { query, found: false, readouts: entries.map(([id, r]) => ({ id, label: r.label })) }
  const best = scored[0]
  return {
    query,
    found: true,
    id: best.id,
    ...best.readout,
    note: 'Đọc theo đúng thứ tự; không bỏ bước kiểm kỹ thuật/ tiền đề vì đó là nguồn sai phổ biến nhất.',
  }
}

/**
 * Ghép: một nghề + một phần mềm/kết quả → hướng dẫn dùng đúng cách.
 * @param {string} industry - nghề.
 * @param {string} target - phần mềm hoặc loại kết quả.
 * @returns {object} hướng dẫn.
 */
export function applyCompetence(industry, target) {
  const software = softwareFor(target ?? industry ?? '')
  const readout = readoutFor(target ?? '')
  return {
    industry,
    target,
    software: software.found === true ? software.software : undefined,
    domain: software.domainLabel ?? software.label,
    readout: readout.found === true ? { id: readout.id, label: readout.label, sequence: readout.sequence, report: readout.report, redFlags: readout.redFlags } : undefined,
    rule: 'Đọc tiền đề/kỹ thuật trước, đọc tổn thương sau, kết luận cuối; mọi con số phải kèm đơn vị và mốc so sánh.',
  }
}
