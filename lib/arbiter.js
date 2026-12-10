/**
 * BỘ TRỌNG TÀI (ARB-1.0) & BỘ LỖI TỰ NHIÊN (ERR-1.0)
 * - Phân xử X-01..X-14 theo thang 8 bậc; spec được kiểm tra nhất quán khi nạp (chống phân xử ngược thang).
 * - Sổ Trọng Tài ghi trong bộ nhớ, có thể lưu bền ra file JSONL (setLedgerFile).
 * - Ngân sách lỗi theo số hộp số & độ dài bài; giới hạn từng mã lỗi được áp dụng thật.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const SPEC_FILE = path.join(here, '..', 'knowledge', 'arbiter-err.json')
const LEDGER_MEM_CAP = 10000

let cache
let ledger = []
let ledgerFile = null

function deepFreeze(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o)
    for (const v of Object.values(o)) deepFreeze(v)
  }
  return o
}

export function validateSpec(spec) {
  const problems = []
  const ranks = (spec?.arbiter?.ladder ?? []).map(r => r.rank)
  if (ranks.length !== 8 || ranks.some((r, i) => r !== i + 1)) problems.push('Thang phải gồm đúng 8 bậc liên tục 1..8.')
  const conflicts = spec?.arbiter?.conflicts ?? {}
  for (let i = 1; i <= 14; i++) {
    const code = `X-${String(i).padStart(2, '0')}`
    const c = conflicts[code]
    if (!c) { problems.push(`Thiếu ${code}.`); continue }
    if (!ranks.includes(c.winnerRank)) problems.push(`${code}: winnerRank ${c.winnerRank} không có trong thang.`)
    if (!c.resolution) problems.push(`${code}: thiếu resolution.`)
    if (c.mode === 'ladder') {
      if (!Array.isArray(c.sides) || c.sides.length !== 2) problems.push(`${code}: mode ladder cần sides gồm 2 bậc.`)
      else if (c.winnerRank !== Math.min(...c.sides)) problems.push(`${code}: winnerRank ${c.winnerRank} ngược thang (sides ${c.sides.join(' vs ')}).`)
    } else if (!['precondition', 'split'].includes(c.mode)) {
      problems.push(`${code}: mode "${c.mode}" không hợp lệ.`)
    }
  }
  const catalog = spec?.naturalErrors?.catalog ?? []
  const seen = new Set()
  for (const e of catalog) {
    if (seen.has(e.code)) problems.push(`Trùng mã ${e.code}.`)
    seen.add(e.code)
    if (!e.gears?.every(g => [1, 2, 3, 4, 5].includes(g))) problems.push(`${e.code}: gears không hợp lệ.`)
    if (!/^1\/(\d+ từ|bài)$/.test(e.limit ?? '')) problems.push(`${e.code}: limit "${e.limit}" không phân tích được.`)
  }
  if (catalog.length !== 15) problems.push(`Danh mục lỗi phải có 15 mã, hiện có ${catalog.length}.`)
  for (const code of spec?.naturalErrors?.gear5Allowed ?? []) {
    if (!seen.has(code)) problems.push(`gear5Allowed chứa mã lạ ${code}.`)
  }
  return problems
}

export function arbiterSpec() {
  if (cache === undefined) {
    const spec = JSON.parse(fs.readFileSync(SPEC_FILE, 'utf8'))
    const problems = validateSpec(spec)
    if (problems.length) throw new Error(`arbiter-err.json không nhất quán:\n- ${problems.join('\n- ')}`)
    cache = deepFreeze(spec)
  }
  return cache
}

export function getLedger() { return ledger.map(r => ({ ...r })) }

export function clearLedger() {
  ledger = []
  if (ledgerFile) fs.writeFileSync(ledgerFile, '', 'utf8')
}

/** Bật lưu bền Sổ Trọng Tài ra file JSONL (nạp lại bản ghi cũ). Truyền null để tắt. */
export function setLedgerFile(file) {
  ledgerFile = file ? path.resolve(file) : null
  if (ledgerFile && fs.existsSync(ledgerFile)) {
    ledger = fs.readFileSync(ledgerFile, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l))
  }
}

/** Kiểm tra mọi bản ghi trong sổ còn khớp spec hiện hành (phát hiện phân xử ngược/lệch). */
export function checkLedgerConsistency() {
  const conflicts = arbiterSpec().arbiter.conflicts
  const violations = []
  for (const r of ledger) {
    const c = conflicts[r.code]
    if (!c) violations.push({ code: r.code, problem: 'mã không còn trong spec' })
    else if (c.winnerRank !== r.winnerRank) violations.push({ code: r.code, problem: `bậc thắng đã ghi ${r.winnerRank} ≠ spec ${c.winnerRank}` })
  }
  return { ok: violations.length === 0, violations, entries: ledger.length }
}

export function resolveConflict(code, context = '', options = {}) {
  const spec = arbiterSpec().arbiter
  const key = String(code ?? '').trim().toUpperCase()
  const item = Object.hasOwn(spec.conflicts, key) ? spec.conflicts[key] : undefined
  if (!item) {
    return {
      ok: false, code: key,
      error: `Mã xung đột "${key}" không có trong bảng ARB-1.0 (chỉ nhận X-01..X-14). Không tự chế cách xử.`,
      unresolvedSteps: spec.unresolvedSteps,
    }
  }
  const winner = spec.ladder.find(r => r.rank === item.winnerRank)
  const scope = String(options.scope ?? '').trim() || undefined
  const ctx = String(context ?? '').trim() || undefined
  const record = {
    code: key, type: item.type, mode: item.mode,
    winnerRank: item.winnerRank, winner: winner?.name ?? `Bậc ${item.winnerRank}`,
    resolution: item.resolution, scope, context: ctx, at: new Date().toISOString(),
  }
  const repeat = ledger.some(r => r.code === key && r.scope === scope && r.context === ctx)
  if (!repeat) {
    ledger.push(record)
    if (ledger.length > LEDGER_MEM_CAP) ledger.splice(0, ledger.length - LEDGER_MEM_CAP)
    if (ledgerFile) fs.appendFileSync(ledgerFile, `${JSON.stringify(record)}\n`, 'utf8')
  }
  return {
    ok: true, arbiterCode: spec.code, principle: spec.principle,
    decision: record, repeat, ledgerCount: ledger.length,
    unresolvedSteps: spec.unresolvedSteps,
  }
}

function allowedUses(limit, wordCount) {
  const m = /^1\/(\d+) từ$/.exec(limit)
  return m ? Math.max(1, Math.floor(wordCount / Number(m[1]))) : 1
}

/**
 * options: { gear, wordCount, existingErrors, usedErrors: { 'N-01': 1, ... } }
 */
export function planNaturalErrors(options = {}) {
  const errSpec = arbiterSpec().naturalErrors
  const gearRaw = String(options.gear ?? '3').trim().toLowerCase()

  if (gearRaw === 'mo' || gearRaw === '0') {
    return { ok: true, code: errSpec.code, gear: 'mo', budget: { min: 0, max: 0, remaining: 0 }, allowedErrors: [], note: 'Số mo: không gieo lỗi tự nhiên.' }
  }
  const gearNum = Number(gearRaw)
  if (![1, 2, 3, 4, 5].includes(gearNum)) {
    return { ok: false, error: `Số không hợp lệ: "${options.gear}". Chỉ nhận 1–5 hoặc mo.` }
  }

  const wordCount = options.wordCount === undefined || options.wordCount === null ? 500 : Number(options.wordCount)
  if (!Number.isFinite(wordCount) || wordCount <= 0) {
    return { ok: false, error: `wordCount phải là số > 0 (nhận "${options.wordCount}").` }
  }

  const used = {}
  for (const [k, v] of Object.entries(options.usedErrors ?? {})) {
    const n = Number(v)
    if (!Number.isFinite(n) || n < 0) return { ok: false, error: `usedErrors["${k}"] không hợp lệ.` }
    used[String(k).toUpperCase()] = Math.floor(n)
  }
  const usedTotal = Object.values(used).reduce((a, b) => a + b, 0)
  const existingErrors = Math.max(Math.max(0, Number(options.existingErrors) || 0), usedTotal)

  let minBudget, maxBudget
  if (wordCount < 300) {
    minBudget = 1
    maxBudget = errSpec.under300WordsMax
  } else {
    const scale = wordCount / 500
    minBudget = Math.max(1, Math.round(errSpec.budgetPer500Words.min * scale))
    maxBudget = Math.max(minBudget, Math.floor(errSpec.budgetPer500Words.max * scale))
  }
  const remaining = Math.max(0, maxBudget - existingErrors)

  const pool = gearNum === 5
    ? errSpec.catalog.filter(e => errSpec.gear5Allowed.includes(e.code) && e.gears.includes(5))
    : errSpec.catalog.filter(e => e.gears.includes(gearNum))

  const allowedErrors = []
  const exhaustedErrors = []
  for (const e of pool) {
    const maxUses = allowedUses(e.limit, wordCount)
    const usedN = used[e.code] ?? 0
    const left = Math.max(0, maxUses - usedN)
    if (left === 0) exhaustedErrors.push(e.code)
    else if (remaining > 0) allowedErrors.push({ ...e, maxUses, used: usedN, remainingUses: left })
  }

  let overdoseWarning = null
  if (existingErrors > maxBudget) overdoseWarning = `Đã VƯỢT ngưỡng lỗi tối đa (${existingErrors}/${maxBudget}, X-13): cân nhắc gỡ bớt lỗi.`
  else if (remaining === 0) overdoseWarning = 'Đã chạm ngưỡng lỗi tối đa (X-13): dừng gieo thêm lỗi.'

  return {
    ok: true, code: errSpec.code, gear: String(gearNum), wordCount, existingErrors,
    budget: { min: minBudget, max: maxBudget, remaining },
    belowMinimum: existingErrors < minBudget,
    overdoseWarning, allowedErrors, exhaustedErrors,
    forbiddenZones: errSpec.forbiddenZones,
    placementRules: errSpec.placementRules,
    prohibitions: errSpec.prohibitions,
  }
}

export function runArbiterTool(args = {}) {
  const mode = String(args.mode ?? (args.code ? 'resolve' : 'errors')).toLowerCase()
  if (mode === 'spec') return { ok: true, ...structuredClone(arbiterSpec()), ledger: getLedger() }
  if (mode === 'ledger') return { ok: true, ledger: getLedger(), consistency: checkLedgerConsistency() }
  if (mode === 'resolve') return resolveConflict(args.code, args.context, { scope: args.scope })
  if (mode === 'errors') return planNaturalErrors(args)
  return { ok: false, error: `mode "${args.mode}" không hợp lệ. Chỉ nhận resolve | errors | spec | ledger.` }
}
