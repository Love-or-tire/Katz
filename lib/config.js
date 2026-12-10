/**
 * Cấu hình của katz-mcp: đọc từ cordis config, ghi đè bằng file người
 * dùng lưu ở `$DSH_HOME/katz/config.json` (trang cài đặt trong GUI ghi
 * vào đây). Không phụ thuộc package ngoài — chỉ node builtins.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

/** Giá trị mặc định; patch cordis và file người dùng cùng đè lên. */
export const DEFAULTS = {
  enabled: true,
  injectPrompt: true,
  personaName: 'Katz',
  learning: 'local',
  language: 'vi',
  innerThinking: 'en',
  escalationRounds: 6,
  humanThreshold: 82,
  similarityThreshold: 12,
  memoryDir: '',
  cloudEndpoint: '',
  cloudPullPath: '/rules',
  cloudToken: '',
  officialPrompt: true,
  officialAutoRefresh: true,
  officialRefreshHours: 6,
  officialPromptLimit: 10,
  rtEnabled: false,
  rtScope: '',
  rtScopeGuard: true,
  rtRecon: true,
  rtWeb: true,
  rtCreds: true,
  rtReport: true,
  councilEnabled: false,
  providers: [],
  councilCandidates: 4,
  councilTimeoutMs: 60000,
  councilCriticize: true,
  councilRefine: true,
  author: 'Love-or-tire',
  authorAlias: 'Katz',
  github: 'https://github.com/Love-or-tire',
}

/** Thư mục home của harness (nơi ở của config/sổ học). */
function dshHome() {
  if (process.env.DSH_HOME) return process.env.DSH_HOME
  if (process.env.DSH_PROFILE_DIR) return path.dirname(path.dirname(process.env.DSH_PROFILE_DIR))
  return path.join(os.homedir(), '.Katz')
}

/** Thư mục chứa dữ liệu của plugin. */
export function dataDir() {
  return path.join(dshHome(), 'katz')
}

/** File cấu hình người dùng. */
export function configFile() {
  return path.join(dataDir(), 'config.json')
}

/** Thư mục bộ nhớ học: mặc định theo canvas gốc — Downloads/AI. */
export function memoryDir(config = {}) {
  if (process.env.KATZ_DATA_DIR) return path.resolve(process.env.KATZ_DATA_DIR)
  const chosen = typeof config.memoryDir === 'string' ? config.memoryDir.trim() : ''
  if (chosen.length > 0) return chosen.replace(/^~/, os.homedir())
  const downloads = path.join(os.homedir(), 'Downloads')
  const base = fs.existsSync(downloads) ? downloads : os.homedir()
  return path.join(base, 'AI')
}

/**
 * Di trú cấu hình từ bản cũ (thư mục `little-sauce`) sang `katz` một lần, để
 * người dùng đã cài bản trước không mất provider/ngưỡng đã đặt.
 */
function migrateLegacy() {
  const target = configFile()
  if (fs.existsSync(target)) return
  const legacy = path.join(dshHome(), 'little-sauce', 'config.json')
  try {
    if (!fs.existsSync(legacy)) return
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.copyFileSync(legacy, target)
  } catch {
    // di trú thất bại thì chạy với mặc định
  }
}

/**
 * Gộp mặc định + patch cordis + file người dùng.
 * @param {object} cordisConfig - config khai báo trong cordis.patch.yml.
 * @returns {object} cấu hình hiệu lực.
 */
export function loadConfig(cordisConfig = {}) {
  migrateLegacy()
  let stored = {}
  try {
    stored = JSON.parse(fs.readFileSync(configFile(), 'utf8'))
  } catch {
    stored = {}
  }
  const merged = { ...DEFAULTS, ...(cordisConfig ?? {}), ...(stored ?? {}) }
  merged.memoryDir = memoryDir(merged)
  merged.personaName = String(merged.personaName ?? 'Katz').trim() || 'Katz'
  merged.escalationRounds = clampInt(merged.escalationRounds, 1, 20, DEFAULTS.escalationRounds)
  merged.humanThreshold = clampInt(merged.humanThreshold, 0, 100, DEFAULTS.humanThreshold)
  merged.similarityThreshold = clampInt(merged.similarityThreshold, 0, 100, DEFAULTS.similarityThreshold)
  if (!['off', 'local', 'cloud'].includes(merged.learning)) merged.learning = 'local'
  return merged
}

/**
 * Ghi đè một phần cấu hình người dùng.
 * @param {object} patch - khoá cần đổi.
 * @returns {object} cấu hình sau khi ghi (đã gộp).
 */
export function saveConfig(patch = {}) {
  const dir = dataDir()
  fs.mkdirSync(dir, { recursive: true })
  let stored = {}
  try {
    stored = JSON.parse(fs.readFileSync(configFile(), 'utf8'))
  } catch {
    stored = {}
  }
  const next = { ...stored }
  for (const [key, value] of Object.entries(patch)) {
    if (key in DEFAULTS) next[key] = value
  }
  const tmp = `${configFile()}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(next, null, 2), 'utf8')
  fs.renameSync(tmp, configFile())
  return loadConfig(next)
}

function clampInt(value, min, max, fallback) {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, Math.round(n)))
}
