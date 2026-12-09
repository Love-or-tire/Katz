/**
 * Bộ kỹ năng tra cứu & suy luận: YouTube, tài liệu chuyên môn, cách dùng phần mềm,
 * suy luận nâng cao. Dữ liệu nằm ở knowledge/skills.json (mở rộng được không cần sửa code).
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const dataFile = path.join(here, '..', 'knowledge', 'skills.json')

let cache
function data() {
  if (cache === undefined) cache = JSON.parse(fs.readFileSync(dataFile, 'utf8'))
  return cache
}

const norm = value =>
  String(value ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')

/** Tìm ngành gần nhất theo tên/kỹ năng. */
export function findDomain(query) {
  const q = norm(query)
  if (q.trim() === '') return undefined
  const domains = data().domains ?? {}
  let best
  let bestScore = 0
  for (const [id, entry] of Object.entries(domains)) {
    const haystack = [id, entry.label, ...(entry.tasks ?? []), ...(entry.software ?? [])].map(norm).join(' | ')
    const tokens = q.split(/[^a-z0-9]+/).filter(t => t.length > 1)
    let score = 0
    for (const token of tokens) if (haystack.includes(token)) score += 1
    if (score > bestScore) {
      bestScore = score
      best = { id, ...entry }
    }
  }
  return bestScore >= 1 ? best : undefined
}

/** Danh mục ngành + phần mềm + nguồn tài liệu. */
export function domains() {
  return Object.entries(data().domains ?? {}).map(([id, entry]) => ({ id, ...entry }))
}

/** Kỹ năng tra YouTube: câu truy vấn, kênh nên chọn, cách lấy transcript, dấu hiệu loại. */
export function youtube({ topic, domain }) {
  const skill = data().youtube
  const hit = findDomain(domain ?? topic ?? '')
  const label = hit?.label ?? domain ?? topic ?? 'chuyên môn'
  const queries = (skill.search_templates ?? []).map(template =>
    template.replaceAll('{domain}', label).replaceAll('{software}', hit?.software?.[0] ?? 'phần mềm chuyên ngành').replaceAll('{task}', topic ?? hit?.tasks?.[0] ?? 'quy trình chuẩn'),
  )
  if (hit?.youtube_queries) queries.unshift(...hit.youtube_queries)
  return {
    topic: topic ?? label,
    domain: label,
    queries: [...new Set(queries)].slice(0, 8),
    operators: skill.operators ?? [],
    prefer_channels: skill.prefer_channels ?? [],
    avoid: skill.avoid ?? [],
    transcript_plan: skill.transcript_plan ?? [],
    output_rule: 'Trích dẫn: tên video · kênh · mốc thời gian · phiên bản phần mềm.',
  }
}

/** Kỹ năng tra tài liệu: toán tử tìm + thứ bậc nguồn + quy tắc kiểm chứng. */
export function docs({ query, domain }) {
  const skill = data().docs
  const hit = findDomain(domain ?? query ?? '')
  const official = hit?.docs ?? []
  const operators = (skill.operators ?? []).map(op =>
    op.replaceAll('{term}', query ?? hit?.tasks?.[0] ?? 'quy trình').replaceAll('{domain}', hit?.label ?? '').replaceAll('{software}', hit?.software?.[0] ?? ''),
  )
  for (const host of official) operators.push(`site:${host} ${query ?? hit?.tasks?.[0] ?? ''}`.trim())
  return {
    query: query ?? hit?.label ?? '',
    domain: hit?.label ?? domain ?? 'chung',
    operators: [...new Set(operators)].slice(0, 10),
    official_sources: official,
    source_tiers: skill.source_tiers ?? [],
    verify_rules: skill.verify_rules ?? [],
  }
}

/** Cách dùng phần mềm: đường dẫn menu, phím tắt, thứ tự tra, cách xử lý khi không thấy chức năng. */
export function howto({ software, task }) {
  const skill = data().howto
  const q = norm(software ?? task ?? '')
  const hit = domains().find(entry => (entry.software ?? []).some(name => norm(name).includes(q) || q.includes(norm(name).split(' ')[0])))
  return {
    software: software ?? hit?.software?.[0] ?? 'phần mềm',
    domain: hit?.label ?? 'chung',
    task: task ?? hit?.tasks?.[0] ?? '',
    steps: skill.steps ?? [],
    shortcuts: skill.universal_shortcuts ?? {},
    fallbacks: skill.fallbacks ?? [],
    docs_urls: (hit?.docs ?? []).map(host => `https://${host}`),
    known_software_in_domain: hit?.software ?? [],
    output_rule: 'Trả về đường dẫn menu từng cấp + phím tắt + phiên bản áp dụng; không mô tả chung chung.',
  }
}

/** Khung suy luận nâng cao cho câu hỏi khó (số liệu, quyết định, chẩn đoán). */
export function reason({ task, kind }) {
  const skill = data().reason
  return {
    task: task ?? '',
    kind: kind ?? 'general',
    scaffold: skill.scaffold ?? [],
    failure_modes: skill.failure_modes ?? [],
    output_rule: 'Mỗi bước phải có dữ kiện hoặc [GIẢ ĐỊNH]; kết luận nêu độ tin cậy và điều kiện áp dụng.',
  }
}
