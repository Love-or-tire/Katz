/**
 * Smart Stage Orchestrator (Cerberus 3.13)
 *   execute -> verify -> polish -> idle (+ restore để trả cấu hình gốc)
 * Khác bản 3.12.0:
 *  - khớp từ khóa theo ranh giới từ (không khớp chuỗi con); không khớp ý định nào thì chỉ giữ `core`;
 *  - autoApply chỉ đổi các nhóm do từ điển quản lý, lưu baseline để `restore`, hỗ trợ dryRun;
 *  - Red Team cần CẢ công cụ kiểm thử trên máy LẪN `scope` (phạm vi được ủy quyền).
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { GROUPS, load, save } from './capabilities.js'
import { profileAllowlist } from './profile.js'
import { detectRedteamToolchain } from './rt-env-guard.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const DICT_FILE = path.join(here, '..', 'knowledge', 'intent-dictionary.json')
const STAGES = ['execute', 'verify', 'polish', 'idle']
const GROUP_FIELDS = ['executeGroups', 'verifyGroups', 'polishGroups']
const TOOL_FIELDS = ['executeTools', 'verifyTools', 'polishTools']

let dictCache

function validateDictionary(d) {
  const groupIds = new Set(GROUPS.map(g => g.id))
  const tools = new Set(GROUPS.flatMap(g => g.tools))
  const problems = []
  if (!Array.isArray(d?.intents) || d.intents.length === 0) problems.push('Từ điển không có intents.')
  for (const i of d?.intents ?? []) {
    if (!i.id || !Array.isArray(i.keywords) || i.keywords.length === 0) problems.push(`Intent "${i.id}": thiếu id/keywords.`)
    for (const f of GROUP_FIELDS) for (const g of i[f] ?? []) if (!groupIds.has(g)) problems.push(`${i.id}.${f}: nhóm lạ "${g}".`)
    for (const f of TOOL_FIELDS) for (const t of i[f] ?? []) if (!tools.has(t)) problems.push(`${i.id}.${f}: tool lạ "${t}".`)
  }
  if (problems.length) throw new Error(`intent-dictionary.json không hợp lệ:\n- ${problems.join('\n- ')}`)
}

export function loadIntentDictionary() {
  if (dictCache === undefined) {
    const d = JSON.parse(fs.readFileSync(DICT_FILE, 'utf8'))
    validateDictionary(d)
    dictCache = d
  }
  return dictCache
}

const unique = arr => Array.from(new Set((arr ?? []).filter(Boolean)))
const ALLOWED = () => profileAllowlist()
const allowTools = list => { const a = ALLOWED(); return a === null ? list : list.filter(t => a.has(t)) }
const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Khớp theo ranh giới từ; từ khóa ASCII thuần cho phép thêm "s" (essay/essays). */
export function matchKeywords(query, keywords) {
  const q = String(query).normalize('NFC').toLowerCase()
  return keywords.filter(kw => {
    const k = String(kw).normalize('NFC').toLowerCase().trim()
    if (!k) return false
    const plural = /^[a-z]+$/.test(k) ? '(?:s)?' : ''
    return new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(k)}${plural}(?![\\p{L}\\p{N}])`, 'u').test(q)
  })
}

function managedGroups(dict) {
  return unique(dict.intents.flatMap(i => GROUP_FIELDS.flatMap(f => i[f] ?? []))).filter(g => g !== 'core')
}

function diffGroups(before, after) {
  const out = {}
  for (const id of GROUPS.map(g => g.id)) {
    if ((before[id] !== false) !== (after[id] !== false)) out[id] = [before[id] !== false, after[id] !== false]
  }
  return out
}

function applyStage(stage, targetGroups, dict, options, dryRun, scopeOk) {
  const current = load(options.configPath)
  const managed = managedGroups(dict)
  const baseline = current._stage?.baseline ?? { ...current.groups }
  const target = new Set(targetGroups)
  const nextGroups = { ...current.groups }
  for (const g of managed) nextGroups[g] = target.has(g)
  if (!scopeOk) nextGroups.redteam = false
  const changes = diffGroups(current.groups, nextGroups)
  if (dryRun) return { applied: false, dryRun: true, changes, groups: nextGroups }
  const saved = save({ ...current, groups: nextGroups, _stage: { stage, baseline } }, { rtEnv: options.rtEnv, path: options.configPath })
  return { applied: true, dryRun: false, changes, groups: saved.groups }
}

export function restoreBaseline(args = {}, options = {}) {
  const current = load(options.configPath)
  const baseline = current._stage?.baseline
  if (!baseline) return { ok: false, error: 'Không có baseline để khôi phục (chưa từng autoApply).' }
  const nextGroups = { ...current.groups, ...baseline }
  const changes = diffGroups(current.groups, nextGroups)
  if (args.dryRun === true) return { ok: true, activeStage: 'restore', dryRun: true, changes, appliedGroups: nextGroups }
  const saved = save({ ...current, groups: nextGroups, _stage: null }, { rtEnv: options.rtEnv, path: options.configPath })
  return { ok: true, activeStage: 'restore', dryRun: false, changes, appliedGroups: saved.groups }
}

export function planPipeline(args = {}, options = {}) {
  const stage = String(args.stage ?? 'execute').trim().toLowerCase()
  if (!STAGES.includes(stage)) {
    return { ok: false, error: `Chặng không hợp lệ: "${args.stage}". Chỉ nhận execute | verify | polish | idle | restore.` }
  }
  const query = String(args.query ?? args.text ?? '').trim()
  if (!query && stage !== 'idle') return { ok: false, error: 'Cần truyền `query` để phân tích kế hoạch bật/tắt tool.' }

  const dict = loadIntentDictionary()
  const rtEnv = options.rtEnv ?? detectRedteamToolchain()
  const scopeOk = typeof args.scope === 'string' && args.scope.trim().length >= 10

  const scored = []
  const redteamBlockedReasons = []
  for (const intent of dict.intents) {
    const matchedKeywords = matchKeywords(query, intent.keywords)
    if (matchedKeywords.length === 0) continue
    if (intent.requiresRedteamEnv) {
      if (!rtEnv.available) { redteamBlockedReasons.push(rtEnv.reason); continue }
      if (!scopeOk) { redteamBlockedReasons.push('Cần truyền `scope` (phạm vi được ủy quyền, ít nhất 10 ký tự) để mở Red Team.'); continue }
    }
    scored.push({ id: intent.id, label: intent.label, score: matchedKeywords.length * (intent.weight ?? 1), matchedKeywords, intent })
  }
  scored.sort((a, b) => b.score - a.score)
  const top = scored.slice(0, 2)
  const active = top.map(t => t.intent)
  const flat = f => active.flatMap(i => i[f] ?? [])

  const managed = managedGroups(dict)
  const stagePlan = {
    execute: { groups: unique(['core', ...flat('executeGroups')]), tools: allowTools(unique(['katz_pipeline', ...flat('executeTools')])), turnOff: [] },
    verify: {
      groups: unique(['core', ...flat('verifyGroups')]), tools: allowTools(unique(['katz_pipeline', ...flat('verifyTools')])),
      turnOff: unique(flat('executeGroups').filter(g => !flat('verifyGroups').includes(g))),
    },
    polish: {
      groups: unique(['core', ...flat('polishGroups')]), tools: allowTools(unique(['katz_pipeline', ...flat('polishTools')])),
      turnOff: unique(flat('verifyGroups').filter(g => !flat('polishGroups').includes(g))),
    },
    idle: { groups: ['core'], tools: allowTools(['katz_pipeline', 'katz_route', 'katz_status']), turnOff: managed },
  }

  let apply = null
  if (args.autoApply === true) {
    apply = applyStage(stage, stagePlan[stage].groups, dict, { ...options, rtEnv }, args.dryRun === true, scopeOk)
  }

  return {
    ok: true,
    query: query || undefined,
    activeStage: stage,
    unmatched: stage !== 'idle' && top.length === 0,
    note: stage !== 'idle' && top.length === 0 ? 'Không khớp ý định nào: chỉ giữ nhóm core. Hãy mô tả rõ hơn hoặc dùng katz_route.' : undefined,
    matchedIntents: top.map(t => ({ id: t.id, label: t.label, score: t.score, matchedKeywords: t.matchedKeywords })),
    currentEnableGroups: stagePlan[stage].groups,
    currentEnableTools: stagePlan[stage].tools,
    turnedOffGroups: stagePlan[stage].turnOff,
    fullLifecycle: stagePlan,
    redteamBlocked: redteamBlockedReasons.length > 0,
    redteamNote: redteamBlockedReasons[0] ?? null,
    autoApplied: apply?.applied === true,
    dryRun: apply?.dryRun === true,
    configChanges: apply?.changes ?? null,
    appliedGroups: apply?.applied ? apply.groups : null,
  }
}

export function switchStage(args = {}, options = {}) {
  if (String(args.stage ?? '').trim().toLowerCase() === 'restore') return restoreBaseline(args, options)
  return planPipeline(args, options)
}

/** Định tuyến câu hỏi: chỉ phân tích, KHÔNG ghi cấu hình. */
export function routeQuery(args = {}, options = {}) {
  const plan = planPipeline({ ...args, stage: 'execute', autoApply: false }, options)
  if (!plan.ok) return plan
  return {
    ok: true,
    query: plan.query,
    unmatched: plan.unmatched,
    matchedIntents: plan.matchedIntents,
    recommendedGroups: plan.currentEnableGroups,
    recommendedTools: plan.currentEnableTools,
    nextStages: { verify: plan.fullLifecycle.verify.tools, polish: plan.fullLifecycle.polish.tools },
    redteamBlocked: plan.redteamBlocked,
    redteamNote: plan.redteamNote,
  }
}
