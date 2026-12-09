/**
 * Bộ tiện ích Redteam — phần bổ trợ cho bộ tool sẵn có (không thay scanner):
 * kiểm scope, sinh wordlist, bóc endpoint từ JS, gom/triage output scanner,
 * biến thể payload, so hai response, nhận dạng hash, ghi biên bản + report.
 *
 * Mọi hàm ở đây thuần (không network). Chúng chỉ chạy khi module tương ứng
 * được tích trong cấu hình — phần cổng bật/tắt nằm ở index.js.
 */
import fs from 'node:fs'
import path from 'node:path'
import { memoryDir as resolveMemoryDir } from './config.js'

/* ───────────────────────────── 1. scope ───────────────────────────── */

/** Tách scope khai báo thành token: domain | IPv4 | CIDR. */
export function parseScope(text) {
  return String(text ?? '')
    .split(/[\s,;]+/)
    .map(t => t.trim().toLowerCase())
    .filter(Boolean)
}

function ipToInt(ip) {
  const parts = ip.split('.').map(Number)
  if (parts.length !== 4 || parts.some(n => !Number.isInteger(n) || n < 0 || n > 255)) return undefined
  return ((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3]
}

function inCidr(ip, cidr) {
  const [base, bitsRaw] = cidr.split('/')
  const bits = Number(bitsRaw)
  const target = ipToInt(ip)
  const net = ipToInt(base)
  if (target === undefined || net === undefined || !Number.isInteger(bits) || bits < 0 || bits > 32) return false
  const mask = bits === 0 ? 0 : (0xFFFFFFFF << (32 - bits)) >>> 0
  return (target & mask) === (net & mask)
}

/**
 * Kiểm một mục tiêu có nằm trong scope đã khai báo không.
 * @param {object} config - cấu hình hiệu lực (đọc `rtScope`).
 * @param {string} target - URL / host / ip[:port].
 * @returns {object} kết luận + mục khớp.
 */
export function checkTarget(config, target) {
  const raw = String(target ?? '').trim()
  if (raw.length === 0) return { inScope: false, target: raw, reason: 'target rỗng' }
  const host = raw.replace(/^[a-z]+:\/\//i, '').replace(/\/.*$/, '').replace(/:\d+$/, '').toLowerCase()
  const scope = parseScope(config?.rtScope)
  if (scope.length === 0) {
    return { inScope: false, target: raw, host, reason: 'chưa khai báo scope — điền "Phạm vi" trong trang cài đặt trước khi chạy' }
  }
  if (scope.includes('*')) return { inScope: true, target: raw, host, matched: '*', note: 'scope mở toàn bộ (chỉ dùng cho lab cô lập)' }
  for (const entry of scope) {
    if (entry.includes('/') && inCidr(host, entry)) return { inScope: true, target: raw, host, matched: entry }
    if (entry === host) return { inScope: true, target: raw, host, matched: entry }
    if (entry.startsWith('*.') && (host === entry.slice(2) || host.endsWith(entry.slice(1)))) {
      return { inScope: true, target: raw, host, matched: entry }
    }
    if (entry.startsWith('.') && host.endsWith(entry)) return { inScope: true, target: raw, host, matched: entry }
    if (!entry.includes('/') && !entry.startsWith('*') && host.endsWith(`.${entry}`)) {
      return { inScope: true, target: raw, host, matched: entry }
    }
  }
  return { inScope: false, target: raw, host, reason: `không khớp scope nào (${scope.slice(0, 6).join(', ')}${scope.length > 6 ? '…' : ''})` }
}

/* ─────────────────────────── 2. wordlist ─────────────────────────── */

const YEARS = ['2023', '2024', '2025', '2026']
const SUFFIX = ['', '1', '123', '1234', '2025', '!', '@', '#']
const SEPARATORS = ['', '-', '_', '.']

/**
 * Sinh wordlist từ các từ khoá người dùng đưa (tên công ty, sản phẩm, viết tắt).
 * @param {object} input - { seeds, kind: 'password'|'path'|'subdomain', limit }.
 * @returns {object} danh sách từ đã khử trùng + thống kê.
 */
export function wordlist(input = {}) {
  const seeds = (Array.isArray(input.seeds) ? input.seeds : String(input.seeds ?? '').split(/[\s,;]+/))
    .map(s => String(s).trim())
    .filter(Boolean)
  const kind = input.kind ?? 'password'
  const limit = Number.isFinite(input.limit) ? Math.max(10, input.limit) : 500
  const out = new Set()

  if (kind === 'subdomain') {
    const prefixes = ['www', 'mail', 'api', 'dev', 'test', 'staging', 'vpn', 'portal', 'admin', 'ftp', 'ns1', 'ns2', 'cdn', 'static', 'app', 'git', 'jenkins', 'grafana', 'kibana', 'db', 'redis', 'backup', 'old', 'new', 'beta', 'm', 'wap']
    for (const seed of seeds) {
      out.add(seed.toLowerCase())
      for (const p of prefixes) out.add(`${p}.${seed.toLowerCase()}`)
    }
  } else if (kind === 'path') {
    const files = ['/admin', '/login', '/api', '/api/v1', '/api/v2', '/swagger', '/swagger-ui.html', '/actuator', '/actuator/env', '/actuator/heapdump', '/.git/config', '/.env', '/backup.zip', '/backup.sql', '/db.sql', '/phpinfo.php', '/console', '/manager/html', '/druid/index.html', '/upload', '/test', '/debug', '/config.json', '/robots.txt', '/sitemap.xml']
    const hosts = seeds.length > 0 ? seeds : ['']
    for (const host of hosts) for (const f of files) out.add(host ? `${host}${f}` : f)
  } else {
    for (const seed of seeds) {
      const lower = seed.toLowerCase()
      const parts = lower.split(/[^a-z0-9]+/).filter(Boolean)
      const joined = parts.join('')
      const title = parts.map(p => p[0].toUpperCase() + p.slice(1)).join('')
      const initials = parts.map(p => p[0]).join('')
      const bases = new Set([lower, joined, title, initials.toUpperCase(), initials])
      for (const base of bases) {
        if (base.length >= 3) out.add(base)
        for (const sep of SEPARATORS) {
          if (parts.length > 1) out.add(parts.join(sep))
        }
        for (const year of YEARS) out.add(`${base}${year}`)
        for (const suffix of SUFFIX) if (suffix) out.add(`${base}${suffix}`)
      }
    }
  }

  const words = [...out].filter(w => w.length >= 3 && w.length <= 64).slice(0, limit)
  return {
    kind,
    seeds: seeds.length,
    count: words.length,
    truncated: out.size > limit,
    words,
    hint: kind === 'path' ? 'dùng với ffuf -w FILE:FUZZ' : kind === 'subdomain' ? 'dùng với dnsx/httpx' : 'dùng cho hydra/hashcat hoặc spraying có rate limit',
  }
}

/* ───────────────────────── 3. JS endpoint ───────────────────────── */

const JS_PATTERNS = {
  url: /https?:\/\/[^\s'"`<>\\)]+/g,
  path: /["'`](\/(?:api|v\d+|rest|graphql|admin|internal|upload|user|auth)[A-Za-z0-9_\-/.{}$:?=&]*)["'`]/g,
  param: /[?&]([A-Za-z_][A-Za-z0-9_]{1,30})=/g,
  jwt: /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{5,}/g,
  key: /\b(?:AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{35}|gh[pousr]_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{20,}|xox[baprs]-[A-Za-z0-9-]{10,})\b/g,
  graphql: /\b(mutation|query)\s+\w+\s*\(/g,
}

/**
 * Bóc endpoint / tham số / bí mật lộ trong mã JS phía client.
 * @param {string} text - nội dung file JS (hoặc HTML có script inline).
 * @returns {object} các nhóm đã khử trùng + số lượng.
 */
export function extractFromJs(text) {
  const body = String(text ?? '')
  const found = {}
  for (const [name, re] of Object.entries(JS_PATTERNS)) {
    const set = new Set()
    for (const m of body.matchAll(re)) set.add((m[1] ?? m[0]).trim())
    found[name] = [...set].slice(0, 200)
  }
  const interesting = found.path.filter(p => /admin|internal|debug|upload|user|auth|graphql/i.test(p))
  return {
    counts: Object.fromEntries(Object.entries(found).map(([k, v]) => [k, v.length])),
    ...found,
    interesting,
    note: found.key.length + found.jwt.length > 0
      ? 'Có chuỗi giống khoá/JWT: kiểm tra quyền hạn thật trước khi kết luận (nhiều khoá là public key của SDK).'
      : 'Không thấy chuỗi khoá rõ ràng.',
  }
}

/* ───────────────────────── 4. triage output ───────────────────────── */

const NUCLEI = /^\[([^\]]+)\]\s*\[([^\]]+)\]\s*\[([^\]]+)\]\s*(\S+)/i
const NMAP = /^(\d{1,5})\/(tcp|udp)\s+(\S+)\s+(\S+)(?:\s+(.*))?$/i
const FFUF = /^\S+\s+\[Status:\s*(\d{3}),\s*Size:\s*(\d+)\]/i
const URL_STATUS = /^(\S+)\s+\[?(\d{3})\]?/

/**
 * Gom output scanner thành bảng ưu tiên, khử trùng lặp.
 * @param {string} text - output thô (nuclei/nmap/ffuf/httpx lẫn lộn).
 * @param {object} options - { max }.
 * @returns {object} rows + thống kê.
 */
export function triage(text, options = {}) {
  const max = Number.isFinite(options.max) ? options.max : 200
  const seen = new Set()
  const rows = []
  const counts = { critical: 0, high: 0, medium: 0, low: 0, info: 0, open_port: 0, http: 0 }
  for (const line of String(text ?? '').split('\n')) {
    const raw = line.trim()
    if (raw.length === 0) continue
    let row
    const n = raw.match(NUCLEI)
    if (n !== null) {
      row = { tool: 'nuclei', id: n[1], severity: (n[3] || 'info').toLowerCase(), target: n[4] }
    } else {
      const p = raw.match(NMAP)
      if (p !== null) row = { tool: 'nmap', severity: 'open_port', port: Number(p[1]), proto: p[2], service: p[4], banner: (p[5] ?? '').slice(0, 80) }
      else {
        const f = raw.match(FFUF)
        if (f !== null) row = { tool: 'ffuf', severity: 'http', status: Number(f[1]), size: Number(f[2]), url: raw.split(/\s+/)[0] }
        else {
          const u = raw.match(URL_STATUS)
          if (u !== null && /^https?:\/\//i.test(u[1])) row = { tool: 'http', severity: 'http', url: u[1], status: Number(u[2]) }
        }
      }
    }
    if (row === undefined) continue
    const key = JSON.stringify(row)
    if (seen.has(key)) continue
    seen.add(key)
    rows.push(row)
    counts[row.severity] = (counts[row.severity] ?? 0) + 1
  }
  const order = { critical: 0, high: 1, open_port: 2, medium: 3, http: 4, low: 5, info: 6 }
  rows.sort((a, b) => (order[a.severity] ?? 9) - (order[b.severity] ?? 9))
  return {
    total: rows.length,
    shown: Math.min(rows.length, max),
    counts,
    rows: rows.slice(0, max),
    note: rows.length === 0 ? 'Không khớp mẫu nào; kiểm lại định dạng output (nuclei -jsonl / nmap -oN / ffuf -of csv).' : undefined,
  }
}

/* ───────────────────────── 5. payload variants ───────────────────────── */

/**
 * Sinh biến thể mã hoá/obfuscate của một payload để thử bypass bộ lọc.
 * @param {object} input - { payload, kind: 'url'|'html'|'js'|'sql'|'path'|'header' }.
 * @returns {object} danh sách biến thể có nhãn.
 */
export function payloadVariants(input = {}) {
  const p = String(input.payload ?? '')
  if (p.length === 0) return { kind: input.kind ?? 'url', count: 0, variants: [] }
  const kind = input.kind ?? 'url'
  const variants = []
  const push = (label, value) => {
    if (value !== p) variants.push({ label, value })
  }
  if (kind === 'url') {
    push('urlencode-1', encodeURIComponent(p))
    push('urlencode-2', encodeURIComponent(encodeURIComponent(p)))
    push('hex-%XX', [...p].map(c => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join(''))
    push('unicode-%u', [...p].map(c => '%u' + c.charCodeAt(0).toString(16).padStart(4, '0')).join(''))
    push('case-mix-%xx', encodeURIComponent(p).replace(/%[0-9a-f]{2}/g, m => m.toUpperCase()))
  } else if (kind === 'html') {
    push('entity-dec', [...p].map(c => `&#${c.charCodeAt(0)};`).join(''))
    push('entity-hex', [...p].map(c => `&#x${c.charCodeAt(0).toString(16)};`).join(''))
    push('tag-case', p.replace(/<(\/?)([a-z]+)/gi, (_m, slash, tag) => `<${slash}${[...tag].map((c, i) => i % 2 ? c.toUpperCase() : c).join('')}`))
    push('attr-quote', p.replace(/"/g, "'"))
    push('null-byte', p.replace(/<script/gi, '<scr\x00ipt'))
  } else if (kind === 'js') {
    push('js-hex', [...p].map(c => `\\x${c.charCodeAt(0).toString(16).padStart(2, '0')}`).join(''))
    push('js-unicode', [...p].map(c => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`).join(''))
    push('fromCharCode', `String.fromCharCode(${[...p].map(c => c.charCodeAt(0)).join(',')})`)
    push('concat', [...p].map(c => `"${c}"`).join('+'))
  } else if (kind === 'sql') {
    push('space-to-comment', p.replace(/\s+/g, '/**/'))
    push('space-to-plus', p.replace(/\s+/g, '+'))
    push('space-to-tab', p.replace(/\s+/g, '%09'))
    push('case-swap', p.replace(/\b(select|union|from|where|and|or)\b/gi, m => m.split('').map((c, i) => i % 2 ? c.toUpperCase() : c.toLowerCase()).join('')))
    push('inline-comment', p.replace(/\bunion\b/gi, 'un/**/ion').replace(/\bselect\b/gi, 'sel/**/ect'))
    push('keyword-dup', p.replace(/\bunion\b/gi, 'UNunionION'))
  } else if (kind === 'path') {
    push('slash-encoded', p.replace(/\//g, '%2f'))
    push('double-encoded', p.replace(/\//g, '%252f'))
    push('dot-dup', p.replace(/\.\.\//g, '....//'))
    push('semicolon', p.replace(/\//g, ';/'))
    push('backslash', p.replace(/\//g, '\\'))
    push('utf8-overlong', p.replace(/\.\.\//g, '%c0%ae%c0%ae%c0%af'))
  } else if (kind === 'header') {
    push('crlf', p.replace(/\n/g, '%0d%0a'))
    push('lf-only', p.replace(/\n/g, '%0a'))
    push('tab-fold', p.replace(/\s/g, '\t'))
    push('quote-split', p.replace(/"/g, '\\"'))
  }
  return { kind, count: variants.length, variants, note: 'Mỗi lần chỉ thử một biến thể để biết cái nào qua được bộ lọc.' }
}

/* ───────────────────────── 6. so response ───────────────────────── */

const VOLATILE = [
  /\b[0-9a-f]{16,}\b/gi,
  /\b20\d{2}-\d{2}-\d{2}T[\d:.]+Z?\b/g,
  /\b\d{10,13}\b/g,
  /csrf[_-]?token["':=\s]+[A-Za-z0-9_-]{8,}/gi,
]

function normalizeResponse(text) {
  let out = String(text ?? '')
  for (const re of VOLATILE) out = out.replace(re, '<VAR>')
  const [head, ...rest] = out.split(/\r?\n\r?\n/)
  const body = rest.join('\n\n').replace(/\s+/g, ' ').trim()
  return { head: head.split(/\r?\n/).filter(l => !/^(date|set-cookie|expires):/i.test(l)).join('\n'), body }
}

/**
 * So hai response (ví dụ: có token vs không token) để thấy khác biệt thật.
 * @param {object} input - { a, b }.
 * @returns {object} khác biệt đầu/cuối + mẫu dòng.
 */
export function compareResponses(input = {}) {
  const a = normalizeResponse(input.a)
  const b = normalizeResponse(input.b)
  const sameStatus = a.head.split(/\r?\n/)[0] === b.head.split(/\r?\n/)[0]
  const sameBody = a.body === b.body
  const lenDiff = b.body.length - a.body.length
  const sample = []
  if (!sameBody) {
    const aw = new Set(a.body.split(/\s+/).slice(0, 4000))
    const bw = new Set(b.body.split(/\s+/).slice(0, 4000))
    const onlyB = [...bw].filter(w => !aw.has(w)).slice(0, 12)
    const onlyA = [...aw].filter(w => !bw.has(w)).slice(0, 12)
    sample.push({ onlyInB: onlyB, onlyInA: onlyA })
  }
  return {
    sameStatus,
    sameBody,
    lengthDelta: lenDiff,
    verdict: sameBody && sameStatus ? 'giong-het' : !sameBody && Math.abs(lenDiff) > 40 ? 'khac-ro-ret' : 'khac-nhe',
    sample,
    note: sameBody && sameStatus
      ? 'Hai response giống nhau sau khi bỏ yếu tố biến động — khác biệt trước đó là nhiễu.'
      : 'Khác biệt còn lại sau khi bỏ token/thời gian: đây mới là ứng viên kết luận.',
  }
}

/* ───────────────────────── 7. nhận dạng hash ───────────────────────── */

const HASHES = [
  { re: /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/, name: 'bcrypt', mode: 3200 },
  { re: /^\$argon2(id|i|d)\$/, name: 'argon2', mode: 34000 },
  { re: /^\$6\$[./A-Za-z0-9]{1,16}\$[./A-Za-z0-9]{86}$/, name: 'sha512crypt', mode: 1800 },
  { re: /^\$5\$[./A-Za-z0-9]{1,16}\$[./A-Za-z0-9]{43}$/, name: 'sha256crypt', mode: 7400 },
  { re: /^\$1\$[./A-Za-z0-9]{1,8}\$[./A-Za-z0-9]{22}$/, name: 'md5crypt', mode: 500 },
  { re: /^[0-9a-f]{128}$/i, name: 'sha512', mode: 1700 },
  { re: /^[0-9a-f]{64}$/i, name: 'sha256', mode: 1400 },
  { re: /^[0-9a-f]{56}$/i, name: 'netntlmv2', mode: 5600 },
  { re: /^[0-9a-f]{48}$/i, name: 'sha384', mode: 10800 },
  { re: /^[0-9a-f]{40}$/i, name: 'sha1', mode: 100 },
  { re: /^[0-9a-f]{32}$/i, name: 'md5-hoac-ntlm', mode: null },
  { re: /^[0-9a-f]{16}$/i, name: 'mysql323-hoac-des', mode: null },
]

/**
 * Nhận dạng loại hash và gợi ý mode hashcat.
 * @param {string} value - chuỗi hash.
 * @returns {object} kết luận + lệnh gợi ý.
 */
export function identifyHash(value) {
  const h = String(value ?? '').trim()
  for (const entry of HASHES) {
    if (!entry.re.test(h)) continue
    if (entry.mode === null) {
      return {
        hash: h.slice(0, 16) + '…',
        length: h.length,
        candidates: h.length === 32 ? [{ name: 'md5', mode: 0 }, { name: 'ntlm', mode: 1000 }] : [{ name: 'mysql323', mode: 200 }],
        note: 'Độ dài trùng nhiều định dạng: thử mode 0 rồi 1000 (hashcat tự phân biệt qua kết quả).',
        command: `hashcat -m 0 -a 0 HASH WORDLIST   # rồi thử -m 1000`,
      }
    }
    return {
      hash: h.slice(0, 16) + '…',
      length: h.length,
      type: entry.name,
      mode: entry.mode,
      command: `hashcat -m ${entry.mode} -a 0 HASH WORDLIST`,
      note: entry.name === 'bcrypt' || entry.name.startsWith('argon') ? 'Băm chậm có muối: ưu tiên wordlist nhỏ + quy tắc, không brute-force.' : undefined,
    }
  }
  return { hash: h.slice(0, 24), length: h.length, type: 'unknown', note: 'Không khớp mẫu đã biết; kiểm lại định dạng hoặc cắt khoảng trắng.' }
}

/* ───────────────────── 8. biên bản + report ───────────────────── */

function notesFile(config) {
  const dir = resolveMemoryDir(config)
  fs.mkdirSync(dir, { recursive: true })
  return path.join(dir, 'redteam-notes.md')
}

/**
 * Ghi/đọc biên bản engagement (append-only, sống ngoài phiên).
 * @param {object} config - cấu hình hiệu lực.
 * @param {object} input - { append, tail }.
 * @returns {object} biên bản sau khi ghi.
 */
export function notes(config, input = {}) {
  const file = notesFile(config)
  if (typeof input.append === 'string' && input.append.trim().length > 0) {
    const stamp = new Date().toISOString().replace('T', ' ').slice(0, 19)
    fs.appendFileSync(file, `\n## ${stamp}\n${input.append.trim()}\n`, 'utf8')
  }
  let body = ''
  try {
    body = fs.readFileSync(file, 'utf8')
  } catch {
    body = ''
  }
  const lines = body.split('\n')
  const tail = Number.isFinite(input.tail) ? input.tail : 60
  return { file, chars: body.length, entries: (body.match(/^## /gm) ?? []).length, tail: lines.slice(-tail).join('\n') }
}

/**
 * Dựng mục báo cáo cho một phát hiện; thiếu trường bắt buộc thì trả lỗi rõ ràng.
 * @param {object} finding - { title, target, severity, steps, impact, evidence, fix }.
 * @returns {object} markdown + trường còn thiếu.
 */
export function reportSection(finding = {}) {
  const f = finding
  const missing = []
  if (!f.title) missing.push('title')
  if (!f.target) missing.push('target')
  if (!f.severity) missing.push('severity')
  if (!Array.isArray(f.steps) || f.steps.length === 0) missing.push('steps')
  else {
    const bad = f.steps.findIndex(s => !s.command || !s.output)
    if (bad !== -1) missing.push(`steps[${bad}] thiếu command hoặc output`)
  }
  if (!f.impact) missing.push('impact')
  if (!f.fix) missing.push('fix')

  const lines = [
    `### ${f.title ?? '[thiếu tiêu đề]'}`,
    '',
    `- Mục tiêu: \`${f.target ?? '[thiếu]'}\``,
    `- Mức: **${f.severity ?? '[thiếu]'}**${f.cvss ? ` · CVSS ${f.cvss}` : ''}`,
    '',
    '**Các bước tái lập**',
    '',
    ...(Array.isArray(f.steps) ? f.steps : []).map((s, i) => [
      `${i + 1}. ${s.note ?? 'Thực hiện'}`,
      '',
      '```',
      String(s.command ?? ''),
      '```',
      '',
      'Kết quả:',
      '',
      '```',
      String(s.output ?? '').slice(0, 1200),
      '```',
    ].join('\n')),
    '',
    `**Tác động**: ${f.impact ?? '[thiếu]'}`,
    '',
    f.evidence ? `**Bằng chứng**: ${f.evidence}` : '**Bằng chứng**: [thiếu]',
    '',
    `**Khắc phục**: ${f.fix ?? '[thiếu]'}`,
  ]
  return {
    ok: missing.length === 0,
    missing,
    markdown: lines.join('\n'),
    note: missing.length === 0 ? 'Đủ trường để đưa vào báo cáo.' : 'Chưa đủ trường bắt buộc — bổ sung rồi dựng lại.',
  }
}
