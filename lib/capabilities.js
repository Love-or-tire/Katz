/**
 * Danh mục chức năng + công tắc bật/tắt.
 *
 * Một chỗ điều khiển MỌI app AI: file `katz.config.json` cạnh `mcp.js`
 * (đổi đường dẫn bằng KATZ_SWITCHES). MCP server chỉ khai báo tool đang bật.
 * Profile `marketplace` (KATZ_PROFILE) là allowlist cứng, cấu hình không vượt được.
 * `redteam` còn bị khóa theo môi trường: cần công cụ kiểm thử trên máy (rt-env-guard).
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { detectRedteamToolchain } from './rt-env-guard.js'
import { profileAllowlist, activeProfile } from './profile.js'

const here = path.dirname(fileURLToPath(import.meta.url))
export const DEFAULT_CONFIG_PATH = path.join(here, '..', 'katz.config.json')
export const CONFIG_PATH = DEFAULT_CONFIG_PATH
export const configPath = p => p ?? process.env.KATZ_SWITCHES ?? DEFAULT_CONFIG_PATH

/** Nhóm chức năng → tool mà nó bật/tắt. Mọi tool ở đây đều có cài đặt thật trong lib/. */
export const GROUPS = [
  { id: 'core', label: 'Lõi · Điều phối & xuất bộ luật', description: 'Trạng thái, điều phối bật/tắt nhóm theo chặng (katz_pipeline), định tuyến câu hỏi (katz_route), xuất bộ luật, kiểm lỗi prompt.', tools: ['katz_status', 'katz_pipeline', 'katz_route', 'katz_export', 'katz_prompt_lint'], default: true },
  { id: 'industry', label: 'Khung ngành nghề', description: '50 nghề, khung canvas, bộ công cụ ngành, kế hoạch áp dụng, lộ trình và checklist nghiệm thu.', tools: ['katz_canvas', 'katz_toolkit', 'katz_apply', 'katz_timeline', 'katz_checklist'], default: true },
  { id: 'pro', label: 'Tính toán & bảng', description: 'Thống kê mô tả xác định (không bịa số), dựng bảng Markdown.', tools: ['katz_stats', 'katz_table'], default: true },
  { id: 'read', label: 'Đọc tài liệu & kết quả', description: 'Đọc văn bản, thẻ phần mềm, quy trình đọc kết quả (kèm cờ đỏ), thẻ năng lực, trích thuật ngữ.', tools: ['katz_read', 'katz_software', 'katz_readout', 'katz_competence', 'katz_glossary'], default: true },
  { id: 'writing', label: 'Viết · Trích dẫn · Kiểm duyệt', description: 'Dàn ý, trích dẫn APA/IEEE/Harvard, kiểm số liệu thiếu nhãn, so trùng, nén văn bản; (full) chấm/sửa văn phong, leo thang, Trọng Tài ARB-1.0.', tools: ['katz_outline', 'katz_cite', 'katz_claims', 'katz_plagiarism', 'katz_brief', 'katz_audit', 'katz_deai', 'katz_escalate', 'katz_arbiter'], default: true },
  { id: 'skills', label: 'Kỹ năng tra cứu & suy luận', description: 'Cách tra YouTube/tài liệu theo ngành, dùng phần mềm chuyên ngành, khung suy luận.', tools: ['katz_youtube', 'katz_docs', 'katz_howto', 'katz_reason'], default: true },
  { id: 'memory', label: 'Sổ học', description: 'Ghi và tra lại tri thức đã học (lưu trên máy bạn).', tools: ['katz_learn', 'katz_recall'], default: true },
  { id: 'sources', label: 'Kho tài liệu chính thống', description: '23 cổng thông tin công khai: danh mục, tra cứu bản đã lưu, làm mới; (full) thêm tài liệu nội bộ.', tools: ['katz_source'], default: true },
  { id: 'council', label: 'Hội đồng đa mô hình', description: 'Gọi song song nhiều nhà cung cấp AI bằng API key của bạn (chỉ bản full, mặc định tắt).', tools: ['katz_council'], default: false },
  { id: 'redteam', label: 'Redteam (chỉ bản full)', description: 'Chỉ mở khi máy có công cụ kiểm thử trong PATH VÀ bạn bật rtEnabled + khai phạm vi. Mặc định khóa.', tools: ['katz_rt'], default: false },
]

export const ALL_TOOLS = GROUPS.flatMap(g => g.tools)

export function defaults() {
  return {
    version: 1,
    enabled: true,
    groups: Object.fromEntries(GROUPS.map(g => [g.id, g.default])),
    note: 'Sửa bằng: katz panel (hoặc sửa tay file này)',
  }
}

export function load(p) {
  try {
    const raw = JSON.parse(fs.readFileSync(configPath(p), 'utf8'))
    const base = defaults()
    return { ...base, ...raw, groups: { ...base.groups, ...(raw?.groups ?? {}) } }
  } catch {
    return defaults()
  }
}

export function save(config, options = {}) {
  const rtEnv = options.rtEnv ?? detectRedteamToolchain()
  const groups = { ...defaults().groups, ...(config?.groups ?? {}) }
  if (!rtEnv.available) groups.redteam = false
  const next = { ...defaults(), ...config, groups, updatedAt: new Date().toISOString() }
  const file = configPath(options.path)
  const tmp = `${file}.tmp`
  fs.writeFileSync(tmp, `${JSON.stringify(next, null, 2)}\n`, 'utf8')
  fs.renameSync(tmp, file)
  return next
}

export function enabledTools(config = load(), options = {}) {
  if (config.enabled === false) return []
  const rtEnv = options.rtEnv ?? detectRedteamToolchain()
  const allow = options.allowlist === undefined ? profileAllowlist() : options.allowlist
  const out = []
  for (const g of GROUPS) {
    if (config.groups[g.id] === false) continue
    if (g.id === 'redteam' && !rtEnv.available) continue
    for (const t of g.tools) if (allow === null || allow.has(t)) out.push(t)
  }
  return out
}

export function describe(config = load(), options = {}) {
  const rtEnv = options.rtEnv ?? detectRedteamToolchain()
  const allow = options.allowlist === undefined ? profileAllowlist() : options.allowlist
  return {
    path: configPath(options.path),
    profile: activeProfile(),
    enabled: config.enabled !== false,
    redteamEnvironment: rtEnv,
    stage: config._stage?.stage ?? null,
    groups: GROUPS.map(g => {
      const locked = g.id === 'redteam' && !rtEnv.available
      const toolsInProfile = g.tools.filter(t => allow === null || allow.has(t))
      const outOfProfile = toolsInProfile.length === 0
      return {
        id: g.id, label: g.label, description: g.description,
        on: !locked && !outOfProfile && config.groups[g.id] !== false,
        lockedOff: locked || outOfProfile,
        lockedReason: locked ? rtEnv.reason : outOfProfile ? 'Không thuộc profile marketplace.' : null,
        tools: toolsInProfile,
      }
    }),
    enabledTools: enabledTools(config, { rtEnv, allowlist: allow }),
    totalTools: ALL_TOOLS.length,
  }
}
