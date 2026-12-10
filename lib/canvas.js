/**
 * Nạp bộ khung canvas đa ngành và tra theo tên nghề / từ khoá / family.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const CANVAS_FILE = path.join(here, '..', 'knowledge', 'canvases.json')

let cache
/** @returns {object} nội dung canvases.json. */
export function canvases() {
  if (cache === undefined) cache = JSON.parse(fs.readFileSync(CANVAS_FILE, 'utf8'))
  return cache
}

/** Bỏ dấu tiếng Việt để so khớp lỏng. */
export function loose(text) {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
}

/** Danh mục gọn: mỗi nghề một dòng, dùng cho system prompt tiết kiệm token. */
export function professionIndex() {
  const data = canvases()
  const byFamily = new Map()
  for (const job of data.professions) {
    const list = byFamily.get(job.family) ?? []
    list.push(job.name)
    byFamily.set(job.family, list)
  }
  const lines = []
  for (const [family, names] of byFamily) {
    lines.push(`- ${data.families[family]?.label ?? family}: ${names.join(' · ')}`)
  }
  return lines.join('\n')
}

/** Từ dừng: không đủ để khẳng định nghề, tránh khớp rác ("tai", "toan", "nghe"). */
const STOPWORDS = new Set([
  'nghe', 'hoan', 'toan', 'khong', 'ton', 'tai', 'va', 'cua', 'cho', 'voi', 'cai', 'nao', 'gi',
  'lam', 'the', 'mot', 'nhu', 'hay', 'thi', 'ma', 'nay', 'do', 'khi', 'de', 'ra', 'vao', 'sau',
  'truoc', 'cung', 'rat', 'hon', 'nhat', 'vien', 'chuyen', 'ky', 'su', 'nha', 'quan', 'ly',
])

/**
 * Tra khung của một nghề. Khớp theo id, tên, rồi family.
 * @param {string} industry - tên nghề hoặc lĩnh vực người dùng nêu.
 * @returns {object|undefined} khung đã gộp family + specifics.
 */
export function findCanvas(industry) {
  const needle = loose(industry).trim()
  if (needle.length < 3) return undefined
  const data = canvases()
  const tokens = needle.split(/[^a-z0-9]+/).filter(t => t.length > 2 && !STOPWORDS.has(t))
  const scored = []
  for (const job of data.professions) {
    const name = loose(job.name)
    const id = loose(job.id)
    let score = 0
    if (id === needle || name === needle) score = 100
    else if (name.includes(needle) || id.includes(needle)) score = 80
    else {
      const hits = tokens.filter(t => name.includes(t) || id.includes(t)).length
      // Một token đơn lẻ quá dễ khớp rác; cần ít nhất hai token cùng trúng.
      score = hits >= 2 ? 40 + hits * 10 : 0
    }
    if (score > 0) scored.push({ job, score })
  }
  if (scored.length === 0) {
    for (const [key, family] of Object.entries(data.families)) {
      if (loose(key).includes(needle) || loose(family.label).includes(needle)) {
        return { matched: family.label, family: key, ...family, exact: false }
      }
    }
    for (const [key, family] of Object.entries(data.families)) {
      const hits = tokens.filter(t => loose(key).includes(t) || loose(family.label).includes(t)).length
      if (hits >= 2) return { matched: family.label, family: key, ...family, exact: false }
    }
    return undefined
  }
  scored.sort((a, b) => b.score - a.score)
  const best = scored[0].job
  const family = data.families[best.family]
  return {
    matched: best.name,
    exact: scored[0].score >= 80,
    profession: best.name,
    family: best.family,
    frame: family.frame,
    standard: family.standard,
    deliverables: family.deliverables,
    failure: family.failure,
    specific: {
      deliverable: best.deliverable,
      metric: best.metric,
      trap: best.trap,
    },
    alternates: scored.slice(1, 4).map(s => s.job.name),
  }
}
