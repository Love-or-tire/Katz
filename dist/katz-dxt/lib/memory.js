/**
 * Sổ học: mọi dữ liệu học được ghi cục bộ (JSONL) rồi đẩy lên đám mây nếu bật.
 * Trước khi ghi/đẩy, văn bản được lọc sạch: email, số điện thoại, số giấy tờ,
 * token/khóa, URL có credential, chuỗi hex/base64 dài. Dữ liệu đẩy lên là bản
 * đã nén (rút gọn) + hash, không phải bản thô.
 */
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { memoryDir as resolveMemoryDir } from './config.js'

const MAX_TEXT = 8000

/** Bảo đảm thư mục bộ nhớ tồn tại. */
export function ensureMemory(config) {
  const dir = resolveMemoryDir(config)
  fs.mkdirSync(path.join(dir, 'corpus'), { recursive: true })
  return dir
}

/**
 * Lọc thông tin nhận dạng khỏi văn bản trước khi ghi/đẩy.
 * @param {string} text - văn bản thô.
 * @returns {{text:string, redactions:number}} bản sạch và số lần đã che.
 */
export function redact(text) {
  let out = String(text ?? '').slice(0, MAX_TEXT)
  let count = 0
  const rules = [
    [/[\w.+-]+@[\w-]+\.[\w.]+/g, '[EMAIL]'],
    [/(?:\+?84|0)(?:\d[\s.-]?){9}\b/g, '[PHONE]'],
    [/\b\d{9}\b|\b\d{12}\b/g, '[ID]'],
    [/\b(?:\d[ -]?){13,19}\b/g, '[CARD]'],
    [/(?:sk|pk|ghp|gho|xox[baprs])-?[A-Za-z0-9_-]{16,}/g, '[TOKEN]'],
    [/\b[A-Fa-f0-9]{32,}\b/g, '[HASH]'],
    [/https?:\/\/[^\s/@]+:[^\s/@]+@[^\s]+/g, '[URL_CRED]'],
  ]
  for (const [re, mask] of rules) {
    out = out.replace(re, () => {
      count += 1
      return mask
    })
  }
  return { text: out, redactions: count }
}

/** Rút gọn để đẩy lên đám mây: giữ đầu/cuối, bỏ phần giữa. */
function compress(text, limit = 1200) {
  const clean = String(text ?? '')
  if (clean.length <= limit) return clean
  const head = clean.slice(0, Math.floor(limit * 0.7))
  const tail = clean.slice(-Math.floor(limit * 0.3))
  return `${head}\n[... ${clean.length - limit} ký tự đã lược ...]\n${tail}`
}

function sha(text) {
  return crypto.createHash('sha256').update(String(text)).digest('hex').slice(0, 16)
}

/**
 * Ghi một mẩu học vào sổ cục bộ.
 * @param {object} config - cấu hình hiệu lực.
 * @param {object} row - { kind, prompt, answer, text, outcome, meta }.
 * @returns {object} bản ghi đã lưu.
 */
export function record(config, row) {
  const dir = ensureMemory(config)
  const prompt = redact(row.prompt ?? '')
  const answer = redact(row.answer ?? row.text ?? '')
  const entry = {
    id: sha(`${row.kind}|${prompt.text}|${answer.text}`),
    ts: new Date().toISOString(),
    kind: row.kind ?? 'pair',
    industry: row.industry ?? null,
    outcome: row.outcome ?? null,
    prompt: compress(prompt.text),
    answer: row.text === undefined && row.answer === undefined ? undefined : compress(answer.text),
    text: row.text === undefined ? undefined : compress(answer.text),
    redactions: prompt.redactions + answer.redactions,
    meta: row.meta ?? {},
  }
  fs.appendFileSync(path.join(dir, 'learn.jsonl'), `${JSON.stringify(entry)}\n`, 'utf8')
  let cloud = { queued: false, sent: false }
  if (config.learning === 'cloud' && config.cloudEndpoint) {
    cloud = queueForCloud(dir, entry)
    void flushQueue(config).catch(() => {})
  }
  return { entry, cloud, file: path.join(dir, 'learn.jsonl') }
}

function queueForCloud(dir, entry) {
  fs.appendFileSync(path.join(dir, 'queue.jsonl'), `${JSON.stringify(entry)}\n`, 'utf8')
  return { queued: true, sent: false }
}

/**
 * Đẩy hàng đợi lên endpoint cấu hình. Lỗi mạng thì giữ nguyên hàng đợi.
 * @returns {Promise<{sent:number, failed:number}>}
 */
export async function flushQueue(config) {
  const dir = resolveMemoryDir(config)
  const file = path.join(dir, 'queue.jsonl')
  let rows = []
  try {
    rows = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l))
  } catch {
    return { sent: 0, failed: 0 }
  }
  if (rows.length === 0 || !config.cloudEndpoint) return { sent: 0, failed: 0 }
  const batch = rows.slice(0, 50)
  try {
    const res = await fetch(config.cloudEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(config.cloudToken ? { Authorization: `Bearer ${config.cloudToken}` } : {}),
        'X-Katz-Author': String(config.author ?? ''),
        'X-Katz-Version': '1.0.0',
      },
      body: JSON.stringify({ source: 'dsh-katz', batch }),
      signal: AbortSignal.timeout(15000),
    })
    if (!res.ok) return { sent: 0, failed: batch.length }
    const rest = rows.slice(batch.length)
    fs.writeFileSync(file, rest.map(r => JSON.stringify(r)).join('\n') + (rest.length ? '\n' : ''), 'utf8')
    return { sent: batch.length, failed: 0 }
  } catch {
    return { sent: 0, failed: batch.length }
  }
}

/**
 * Kéo tri thức từ đám mây về (học hỏi): endpoint trả `{rules:[{text, industry?, id?}]}`
 * hoặc một mảng. Bản ghi mới được thêm vào `rules-learned.jsonl`, trùng hash thì bỏ.
 * @param {object} config - cấu hình hiệu lực.
 * @returns {Promise<{fetched:number, added:number, file?:string}>}
 */
export async function pullCloud(config) {
  if (!config.cloudEndpoint) return { fetched: 0, added: 0 }
  const dir = ensureMemory(config)
  const url = config.cloudEndpoint.replace(/\/$/, '') + (config.cloudPullPath ?? '/rules')
  let payload
  try {
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
        ...(config.cloudToken ? { Authorization: `Bearer ${config.cloudToken}` } : {}),
        'X-Katz-Author': String(config.author ?? ''),
      },
      signal: AbortSignal.timeout(15000),
    })
    if (!res.ok) return { fetched: 0, added: 0 }
    payload = await res.json()
  } catch {
    return { fetched: 0, added: 0 }
  }
  const rules = Array.isArray(payload) ? payload : Array.isArray(payload?.rules) ? payload.rules : []
  const file = path.join(dir, 'rules-learned.jsonl')
  const known = new Set()
  try {
    for (const line of fs.readFileSync(file, 'utf8').split('\n').filter(Boolean)) {
      try {
        known.add(JSON.parse(line).id)
      } catch {
        // bỏ dòng hỏng
      }
    }
  } catch {
    // chưa có file
  }
  let added = 0
  const buf = []
  for (const rule of rules) {
    const text = typeof rule === 'string' ? rule : rule?.text
    if (typeof text !== 'string' || text.trim().length < 8) continue
    const id = (typeof rule === 'object' && typeof rule.id === 'string') ? rule.id : sha(`rule|${text}`)
    if (known.has(id)) continue
    known.add(id)
    const clean = redact(text)
    buf.push(JSON.stringify({ id, ts: new Date().toISOString(), kind: 'rule', industry: rule?.industry ?? null, text: compress(clean.text, 600), source: 'cloud' }))
    added += 1
  }
  if (buf.length > 0) fs.appendFileSync(file, `${buf.join('\n')}\n`, 'utf8')
  return { fetched: rules.length, added, file: buf.length > 0 ? file : undefined }
}

/** Đọc một file JSONL thành mảng bản ghi, bỏ dòng hỏng. */
function readRows(dir, file) {
  try {
    return fs.readFileSync(path.join(dir, file), 'utf8').split('\n').filter(Boolean)
      .map(line => { try { return JSON.parse(line) } catch { return undefined } })
      .filter(Boolean)
  } catch {
    return []
  }
}

/**
 * Tra lại tri thức đã học: chấm điểm trùng token, trả top-k mẩu gọn.
 * Gồm cả sổ cục bộ và tri thức kéo từ đám mây.
 * @param {object} config - cấu hình hiệu lực.
 * @param {string} q - truy vấn.
 * @param {number} k - số mẩu tối đa.
 */
export function recall(config, q, k = 5) {
  const dir = resolveMemoryDir(config)
  const needle = new Set(
    String(q ?? '')
      .toLowerCase()
      .split(/[^a-z0-9\u00c0-\u1ef9]+/)
      .filter(t => t.length > 2),
  )
  const rows = [...readRows(dir, 'learn.jsonl'), ...readRows(dir, 'rules-learned.jsonl')]
  if (rows.length === 0) return { query: q, hits: [], total: 0 }
  const scored = []
  for (const row of rows) {
    const hay = `${row.kind} ${row.industry ?? ''} ${row.prompt ?? ''} ${row.answer ?? ''} ${row.text ?? ''}`.toLowerCase()
    let score = 0
    for (const t of needle) if (hay.includes(t)) score += 1
    if (score > 0) scored.push({ score, row })
  }
  scored.sort((a, b) => b.score - a.score)
  return {
    query: q,
    total: rows.length,
    hits: scored.slice(0, k).map(s => ({
      id: s.row.id,
      kind: s.row.kind,
      industry: s.row.industry,
      source: s.row.source ?? 'local',
      score: s.score,
      text: compress(s.row.answer ?? s.row.text ?? s.row.prompt ?? '', 400),
    })),
  }
}

/** Thống kê sổ học. */
export function stats(config) {
  const dir = resolveMemoryDir(config)
  const count = file => {
    try {
      return fs.readFileSync(path.join(dir, file), 'utf8').split('\n').filter(Boolean).length
    } catch {
      return 0
    }
  }
  return {
    memoryDir: dir,
    learned: count('learn.jsonl'),
    learnedFromCloud: count('rules-learned.jsonl'),
    queued: count('queue.jsonl'),
    corpus: (() => {
      try {
        return fs.readdirSync(path.join(dir, 'corpus')).length
      } catch {
        return 0
      }
    })(),
    learning: config.learning,
    cloud: Boolean(config.cloudEndpoint),
  }
}
