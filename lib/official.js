/**
 * Kho tài liệu chính thống dùng cục bộ: danh mục nguồn (knowledge/official-sources.json)
 * + bản lấy về có kiểm chứng (sha256, thời điểm, trạng thái) nằm ở
 * `<memoryDir>/official/`. Phiên mới đọc thẳng từ đĩa nên không cần phiên cũ.
 *
 * Nguyên tắc: chỉ lấy trang vào của nguồn, không crawl sâu, không vượt robots;
 * mỗi bản ghi đều nói rõ "lấy lúc nào" để người đọc tự đánh giá độ tươi.
 */
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { memoryDir as resolveMemoryDir } from './config.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const CATALOG_FILE = path.join(here, '..', 'knowledge', 'official-sources.json')

const MAX_BODY = 20000
const EXCERPT = 600
const FETCH_TIMEOUT = 12000
const UA = 'katz-mcp/1.1 (local knowledge cache; +https://github.com/Love-or-tire)'

let catalogCache

/** Danh mục nguồn chính thống đi kèm plugin. */
export function catalog() {
  if (catalogCache === undefined) catalogCache = JSON.parse(fs.readFileSync(CATALOG_FILE, 'utf8'))
  return catalogCache
}

/** Thư mục lưu bản lấy về + tài liệu nội bộ. */
export function officialDir(config) {
  const dir = path.join(resolveMemoryDir(config), 'official')
  fs.mkdirSync(path.join(dir, 'school'), { recursive: true })
  return dir
}

function indexFile(config) {
  return path.join(officialDir(config), 'index.json')
}

/** @returns {object} index { [id]: record }. */
export function loadIndex(config) {
  try {
    return JSON.parse(fs.readFileSync(indexFile(config), 'utf8'))
  } catch {
    return {}
  }
}

function saveIndex(config, index) {
  const file = indexFile(config)
  const tmp = `${file}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(index, null, 2), 'utf8')
  fs.renameSync(tmp, file)
  indexRevision += 1
}

function sha256(text) {
  return crypto.createHash('sha256').update(text).digest('hex')
}

/** Bóc tiêu đề + văn bản khỏi HTML thô. */
export function extract(html) {
  const head = String(html ?? '')
  const title = (head.match(/<title[^>]*>([\s\S]{1,300}?)<\/title>/i)?.[1] ?? '').replace(/\s+/g, ' ').trim()
  const body = head
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#(\d+);/g, (_m, code) => String.fromCharCode(Number(code)))
    .replace(/\s+/g, ' ')
    .trim()
  return { title, text: body }
}

/**
 * Lấy một nguồn.
 * @param {object} config - cấu hình hiệu lực.
 * @param {object} source - bản ghi trong danh mục.
 * @param {object} options - { fetchImpl, force }.
 * @returns {Promise<object>} bản ghi index mới.
 */
async function fetchOne(config, source, options = {}) {
  const doFetch = options.fetchImpl ?? globalThis.fetch
  const dir = officialDir(config)
  const startedAt = new Date().toISOString()
  try {
    const res = await doFetch(source.url, {
      headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5' },
      redirect: 'follow',
      signal: AbortSignal.timeout(FETCH_TIMEOUT),
    })
    if (!res.ok) {
      return { ...base(source), fetchedAt: startedAt, status: `http-${res.status}`, note: 'Nguồn trả mã lỗi; giữ bản cũ nếu có.' }
    }
    const raw = await res.text()
    const { title, text } = extract(raw)
    const body = text.slice(0, MAX_BODY)
    fs.writeFileSync(path.join(dir, `${source.id}.txt`), body, 'utf8')
    return {
      ...base(source),
      fetchedAt: startedAt,
      status: 'ok',
      title: title || source.name,
      chars: body.length,
      sha256: sha256(body),
      excerpt: body.slice(0, EXCERPT),
    }
  } catch (error) {
    const timeout = String(error?.name ?? '').includes('Timeout') || String(error?.message ?? '').includes('timeout')
    return {
      ...base(source),
      fetchedAt: startedAt,
      status: timeout ? 'timeout' : 'fetch-failed',
      note: String(error?.message ?? error).slice(0, 200),
    }
  }
}

function base(source) {
  return {
    id: source.id,
    name: source.name,
    kind: source.kind ?? 'other',
    url: source.url,
    trust: source.trust ?? '',
    cadenceHours: Number.isFinite(source.cadenceHours) ? source.cadenceHours : 24,
  }
}

/**
 * Làm mới các nguồn đến hạn (hoặc tất cả khi force).
 * @param {object} config - cấu hình hiệu lực.
 * @param {object} options - { ids, force, fetchImpl, concurrency, catalogOverride }.
 * @returns {Promise<object>} báo cáo từng nguồn.
 */
export async function refresh(config, options = {}) {
  const sources = (options.catalogOverride ?? catalog().sources).filter(s => s.url)
  const wanted = Array.isArray(options.ids) && options.ids.length > 0
    ? sources.filter(s => options.ids.includes(s.id))
    : sources
  const index = loadIndex(config)
  const now = Date.now()
  const due = wanted.filter(source => {
    if (options.force === true) return true
    const record = index[source.id]
    if (record === undefined || typeof record.fetchedAt !== 'string') return true
    const ageHours = (now - Date.parse(record.fetchedAt)) / 3600000
    return !Number.isFinite(ageHours) || ageHours >= (source.cadenceHours ?? 24)
  })

  const concurrency = Math.max(1, Math.min(4, Number.isFinite(options.concurrency) ? options.concurrency : 2))
  const results = []
  let cursor = 0
  async function worker() {
    while (cursor < due.length) {
      const source = due[cursor]
      cursor += 1
      const record = await fetchOne(config, source, options)
      index[source.id] = record
      results.push({ id: record.id, name: record.name, status: record.status, chars: record.chars ?? 0 })
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker))
  saveIndex(config, index)

  const school = indexSchool(config)
  return {
    considered: wanted.length,
    refreshed: results.length,
    skipped: wanted.length - due.length,
    ok: results.filter(r => r.status === 'ok').length,
    failed: results.filter(r => r.status !== 'ok').length,
    results: results.sort((a, b) => a.id.localeCompare(b.id)),
    school,
  }
}

/** Đánh index tài liệu nội bộ (trường, công ty, chứng chỉ) người dùng thả vào official/school/. */
export function indexSchool(config) {
  const dir = path.join(officialDir(config), 'school')
  const index = loadIndex(config)
  let added = 0
  let names = []
  for (const name of fs.readdirSync(dir)) {
    if (!/\.(txt|md)$/i.test(name)) continue
    const full = path.join(dir, name)
    const text = fs.readFileSync(full, 'utf8')
    const id = `school:${name.replace(/\.(txt|md)$/i, '')}`
    const hash = sha256(text)
    if (index[id]?.sha256 === hash) continue
    index[id] = {
      id,
      name: name.replace(/\.(txt|md)$/i, ''),
      kind: 'school',
      url: null,
      trust: 'Tài liệu nội bộ do người dùng đưa vào; không phải nguồn công bố.',
      fetchedAt: new Date().toISOString(),
      status: 'local',
      chars: text.length,
      sha256: hash,
      excerpt: text.slice(0, EXCERPT),
    }
    added += 1
    names.push(id)
  }
  if (added > 0) saveIndex(config, index)
  return { added, scanned: names.length }
}

/**
 * Thêm một tài liệu nội bộ (văn bản xác nhận của trường, chứng chỉ, biên bản).
 * @param {object} config - cấu hình hiệu lực.
 * @param {object} doc - { name, text, kind }.
 * @returns {object} bản ghi index.
 */
export function addLocal(config, doc) {
  const name = String(doc?.name ?? '').trim()
  const text = String(doc?.text ?? '')
  if (name.length === 0 || text.trim().length < 10) throw new Error('cần name và text (>=10 ký tự)')
  const safe = name.replace(/[^\p{L}\p{N}_-]+/gu, '-').slice(0, 80)
  const dir = path.join(officialDir(config), 'school')
  fs.writeFileSync(path.join(dir, `${safe}.txt`), text, 'utf8')
  indexSchool(config)
  const index = loadIndex(config)
  return index[`school:${safe}`] ?? { id: `school:${safe}`, name: safe, status: 'local' }
}

/** Cache digest theo mtime + số lần ghi index để prompt assembly không đọc đĩa mỗi bước. */
let digestCache = { key: '', value: '' }
/** Tăng mỗi lần ghi index.json để cache digest không bị "dính" khi ghi trong cùng một ms. */
let indexRevision = 0

/**
 * Tóm tắt gọn cho system prompt: nguồn nào đã có, lấy lúc nào, mở bằng gì.
 * @param {object} config - cấu hình hiệu lực.
 * @param {number} limit - số dòng tối đa.
 * @returns {string} phần thân digest (rỗng nếu chưa có gì).
 */
export function digest(config, limit = 10) {
  let mtime = 0
  try {
    mtime = fs.statSync(indexFile(config)).mtimeMs
  } catch {
    return ''
  }
  const key = `${indexFile(config)}|${mtime}|${indexRevision}|${limit}`
  if (digestCache.key === key) return digestCache.value
  const index = loadIndex(config)
  const rows = Object.values(index)
    .filter(record => record.status === 'ok' || record.status === 'local')
    .sort((a, b) => {
      const rank = kind => (kind === 'legal' ? 0 : kind === 'school' ? 1 : kind === 'standard' ? 2 : 3)
      const byKind = rank(a.kind) - rank(b.kind)
      return byKind !== 0 ? byKind : String(b.fetchedAt).localeCompare(String(a.fetchedAt))
    })
    .slice(0, limit)
  if (rows.length === 0) return ''
  const value = rows.map(record => {
    const day = String(record.fetchedAt ?? '').slice(0, 10)
    const sample = String(record.excerpt ?? '').slice(0, 130).replace(/\s+/g, ' ')
    return `- [${record.kind}] ${record.name} · lấy ${day} · ${record.chars} ký tự — ${sample}`
  }).join('\n')
  digestCache = { key, value }
  return value
}

/**
 * Tìm trong bản đã lấy về + tài liệu nội bộ.
 * @param {object} config - cấu hình hiệu lực.
 * @param {string} q - truy vấn.
 * @param {number} k - số kết quả.
 * @returns {object} kết quả kèm trích đoạn và thời điểm lấy.
 */
export function search(config, q, k = 5) {
  const dir = officialDir(config)
  const index = loadIndex(config)
  const terms = String(q ?? '').toLowerCase().split(/\s+/).filter(t => t.length > 2)
  const hits = []
  for (const record of Object.values(index)) {
    const bodyFile = path.join(dir, `${record.id}.txt`)
    const schoolFile = record.id?.startsWith('school:') ? path.join(dir, 'school', `${record.id.slice(7)}.txt`) : undefined
    let body = ''
    try {
      body = fs.readFileSync(schoolFile ?? bodyFile, 'utf8')
    } catch {
      body = record.excerpt ?? ''
    }
    if (body.length === 0) continue
    const hay = body.toLowerCase()
    let score = 0
    for (const term of terms) {
      let at = hay.indexOf(term)
      while (at !== -1) {
        score += 1
        at = hay.indexOf(term, at + term.length)
        if (score > 200) break
      }
    }
    if (score === 0) continue
    const first = terms.length > 0 ? hay.indexOf(terms[0]) : 0
    const from = Math.max(0, first - 120)
    hits.push({
      id: record.id,
      name: record.name,
      kind: record.kind,
      status: record.status,
      fetchedAt: record.fetchedAt,
      sha256: record.sha256,
      score,
      snippet: body.slice(from, from + 320).replace(/\s+/g, ' ').trim(),
    })
  }
  hits.sort((a, b) => b.score - a.score)
  return { query: q, total: hits.length, hits: hits.slice(0, k) }
}

/** Trạng thái kho tài liệu. */
export function stats(config) {
  const index = loadIndex(config)
  const records = Object.values(index)
  const byKind = {}
  for (const record of records) byKind[record.kind] = (byKind[record.kind] ?? 0) + 1
  return {
    dir: officialDir(config),
    catalog: catalog().sources.length,
    cached: records.filter(r => r.status === 'ok').length,
    local: records.filter(r => r.status === 'local').length,
    failed: records.filter(r => !['ok', 'local'].includes(r.status)).length,
    byKind,
    newest: records
      .filter(r => typeof r.fetchedAt === 'string')
      .sort((a, b) => String(b.fetchedAt).localeCompare(String(a.fetchedAt)))[0]?.fetchedAt ?? null,
    sources: records
      .sort((a, b) => String(a.id).localeCompare(String(b.id)))
      .map(r => ({ id: r.id, name: r.name, kind: r.kind, status: r.status, fetchedAt: r.fetchedAt, chars: r.chars ?? 0 })),
  }
}
