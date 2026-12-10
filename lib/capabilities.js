/**
 * Danh mục chức năng + công tắc bật/tắt.
 *
 * Một chỗ duy nhất điều khiển được MỌI app AI: file `katz.config.json` nằm cạnh
 * `mcp.js`. MCP server đọc file này khi khởi động và chỉ khai báo những tool
 * đang bật, nên công tắc có hiệu lực ở Claude, Cursor, Antigravity, ChatGPT/Codex…
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const CONFIG_PATH = path.join(here, '..', 'katz.config.json')

/** Nhóm chức năng → tool mà nó bật/tắt. */
export const GROUPS = [
  {
    id: 'core',
    label: 'Lõi & xuất bộ luật',
    description: 'Điều phối 3 chặng (katz_pipeline), trạng thái, xuất bộ luật cho AI khác.',
    tools: ['katz_pipeline', 'katz_status', 'katz_export'],
    default: true,
  },
  {
    id: 'industry',
    label: 'Khung ngành nghề',
    description: '50 nghề, khung canvas, bộ công cụ ngành, kế hoạch áp dụng.',
    tools: ['katz_canvas', 'katz_toolkit', 'katz_apply'],
    default: true,
  },
  {
    id: 'read',
    label: 'Đọc tài liệu & kết quả',
    description: 'Đọc hợp đồng/văn bản, thẻ phần mềm, quy trình đọc X-quang/CT/ECG/bản vẽ/log.',
    tools: ['katz_read', 'katz_software', 'katz_readout', 'katz_competence'],
    default: true,
  },
  {
    id: 'writing',
    label: 'Kiểm duyệt văn phong',
    description: 'Chấm văn AI, sửa cơ học, kiểm số liệu thiếu nhãn, chống đạo văn, leo thang, nén văn bản.',
    tools: ['katz_audit', 'katz_deai', 'katz_claims', 'katz_plagiarism', 'katz_escalate', 'katz_brief'],
    default: true,
  },
  {
    id: 'skills',
    label: 'Kỹ năng tra cứu & suy luận',
    description: 'YouTube theo ngành, tra tài liệu chính thống, cách dùng phần mềm chuyên ngành, khung suy luận nâng cao.',
    tools: ['katz_youtube', 'katz_docs', 'katz_howto', 'katz_reason'],
    default: true,
  },
  {
    id: 'memory',
    label: 'Sổ học',
    description: 'Ghi và tra lại tri thức đã học (sống ngoài phiên, dùng chung mọi app).',
    tools: ['katz_learn', 'katz_recall'],
    default: true,
  },
  {
    id: 'sources',
    label: 'Kho tài liệu chính thống',
    description: '23 cổng thông tin, tự lấy theo nhịp, tra cứu bản đã lưu, thêm tài liệu nội bộ.',
    tools: ['katz_source'],
    default: true,
  },
  {
    id: 'council',
    label: 'Hội đồng đa mô hình',
    description: 'Gọi song song nhiều nhà cung cấp, phản biện chéo, chọn bản tốt nhất (cần API key).',
    tools: ['katz_council', 'katz_providers', 'katz_ask'],
    default: false,
  },
  {
    id: 'redteam',
    label: 'Bộ công cụ Redteam',
    description: 'Scope, wordlist, bóc JS, triage, payload, so response, hash (chỉ bật khi có phạm vi).',
    tools: ['katz_rt'],
    default: false,
  },
]

/** Cấu hình mặc định. */
export function defaults() {
  return {
    version: 1,
    enabled: true,
    groups: Object.fromEntries(GROUPS.map(group => [group.id, group.default])),
    note: 'Sửa bằng: katz panel  (hoặc sửa tay file này)',
  }
}

/** Đọc cấu hình từ đĩa (thiếu thì trả mặc định, không ghi). */
export function load() {
  try {
    const raw = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'))
    const base = defaults()
    return {
      ...base,
      ...raw,
      groups: { ...base.groups, ...(raw?.groups ?? {}) },
    }
  } catch {
    return defaults()
  }
}

/** Ghi cấu hình (atomic). */
export function save(config) {
  const next = {
    ...defaults(),
    ...config,
    groups: { ...defaults().groups, ...(config?.groups ?? {}) },
    updatedAt: new Date().toISOString(),
  }
  const tmp = `${CONFIG_PATH}.tmp`
  fs.writeFileSync(tmp, `${JSON.stringify(next, null, 2)}\n`, 'utf8')
  fs.renameSync(tmp, CONFIG_PATH)
  return next
}

/** Danh sách tool đang bật. */
export function enabledTools(config = load()) {
  if (config.enabled === false) return []
  const out = []
  for (const group of GROUPS) {
    if (config.groups[group.id] === false) continue
    out.push(...group.tools)
  }
  return out
}

/** Bảng mô tả để in ra CLI / trả về MCP. */
export function describe(config = load()) {
  return {
    path: CONFIG_PATH,
    enabled: config.enabled !== false,
    groups: GROUPS.map(group => ({
      id: group.id,
      label: group.label,
      description: group.description,
      on: config.groups[group.id] !== false,
      tools: group.tools,
    })),
    enabledTools: enabledTools(config),
    totalTools: GROUPS.reduce((n, g) => n + g.tools.length, 0),
  }
}
