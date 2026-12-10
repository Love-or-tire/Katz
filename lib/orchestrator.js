/**
 * Bộ điều phối 3 chặng (Cerberus v3.12.0), dùng danh mục nhóm có sẵn trong `capabilities.js`.
 *   execute -> verify -> polish -> idle
 * Mỗi chặng quyết định nhóm tool nào BẬT. Nhóm `core` và `memory` luôn bật.
 * `council` và `redteam` không bao giờ được bật tự động.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { GROUPS, load, save, enabledTools } from './capabilities.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const DICT_FILE = path.join(here, '..', 'knowledge', 'intent-dictionary.json')

export const STAGES = ['execute', 'verify', 'polish', 'idle']

/** Nhóm mặc định của từng chặng (cộng thêm nhóm từ từ điển ý định). */
const STAGE_GROUPS = {
  execute: ['industry', 'read', 'skills', 'sources'],
  verify: ['sources', 'skills', 'writing'],
  polish: ['writing'],
  idle: [],
}
const ALWAYS_ON = ['core', 'memory']
const MANAGED = ['industry', 'read', 'writing', 'skills', 'sources']
const NEVER_AUTO = new Set(['council', 'redteam'])

let dictCache
export function loadIntentDictionary() {
  if (dictCache === undefined) dictCache = JSON.parse(fs.readFileSync(DICT_FILE, 'utf8'))
  return dictCache
}

/** Tìm các ý định khớp với câu hỏi (theo từ khoá, có trọng số). */
export function matchIntents(query, dict = loadIntentDictionary()) {
  const lower = String(query).toLowerCase()
  return dict.intents
    .map(intent => {
      const hits = intent.keywords.filter(kw => lower.includes(kw.toLowerCase()))
      return { id: intent.id, label: intent.label, score: hits.length * (intent.weight ?? 1), hits, intent }
    })
    .filter(m => m.hits.length > 0)
    .sort((a, b) => b.score - a.score)
}

/** Nhóm cần bật cho một chặng = mặc định của chặng + nhóm từ các ý định khớp. */
export function groupsForStage(stage, matches) {
  const key = `${stage}Groups`
  const fromIntents = matches.flatMap(m => m.intent[key] ?? [])
  const wanted = new Set([...ALWAYS_ON, ...STAGE_GROUPS[stage], ...fromIntents])
  return [...wanted].filter(g => GROUPS.some(x => x.id === g) && !NEVER_AUTO.has(g))
}

/**
 * Lập kế hoạch bật/tắt cho chặng. Chỉ ghi `katz.config.json` khi `autoApply` là true.
 * Lưu ý: MCP client chỉ nhận danh sách tool mới sau khi khởi động lại server.
 */
export function switchStage(args = {}, options = {}) {
  const query = String(args.query ?? '').trim()
  const stage = String(args.stage ?? 'execute').toLowerCase()
  if (!STAGES.includes(stage)) {
    return { ok: false, error: `stage phải là một trong: ${STAGES.join(', ')}` }
  }

  const matches = query ? matchIntents(query, options.dict) : []
  const turnOn = new Set(groupsForStage(stage, matches))
  const config = options.config ?? load()
  const nextGroups = { ...config.groups }
  for (const g of MANAGED) nextGroups[g] = turnOn.has(g)
  for (const g of ALWAYS_ON) nextGroups[g] = true

  let saved = false
  if (args.autoApply === true) {
    save({ ...config, groups: nextGroups })
    saved = true
  }
  const effective = { ...config, groups: nextGroups }
  return {
    ok: true,
    activeStage: stage,
    matchedIntents: matches.map(m => ({ id: m.id, label: m.label, keywords: m.hits })),
    groupsOn: GROUPS.filter(g => nextGroups[g.id] !== false).map(g => g.id),
    currentEnableTools: enabledTools(effective),
    saved,
    note: saved ? 'Đã ghi katz.config.json. Khởi động lại MCP server để áp dụng.' : 'Chỉ là kế hoạch. Truyền autoApply: true để ghi.',
  }
}
