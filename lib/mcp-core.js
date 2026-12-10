/**
 * Lõi MCP dùng chung cho cả stdio (mcp.js) và HTTP (mcp-http.js):
 * danh sách tool + bộ xử lý JSON-RPC. Không chứa transport.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { VERSION as PKG_VERSION } from './version.js'
const VERSION = PKG_VERSION
import { enabledTools, load as loadCaps } from './capabilities.js'
import { activeProfile, profileSourceActions } from './profile.js'
import { ANNOTATIONS } from './annotations.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(here, '..')
export { PKG_VERSION, root }

/* Nạp lười các module dùng chung (tránh khởi động chậm khi client chỉ ping). */
const mods = {}
const MODULES = ["canvas","toolkit","competence","official","facts","plagiarism","brief","skills","config","stats","table","cite","outline","glossary","timeline","checklist","prompt-lint"]
async function lib() {
  if (mods.ready) return mods
  for (const name of MODULES) {
    try {
      mods[name.replace(/-(\w)/g, (_, c) => c.toUpperCase())] = await import(`./${name}.js`)
    } catch (error) {
      // Bản marketplace không chứa mọi module; tool cần module vắng đã bị lọc khỏi danh sách.
      if (error?.code !== 'ERR_MODULE_NOT_FOUND') throw error
    }
  }
  mods.ready = true
  return mods
}

/** Cấu hình đọc từ đĩa (cùng thư mục với plugin Katz) + biến môi trường. */
async function config() {
  const m = await lib()
  const raw = process.env.KATZ_CONFIG ? JSON.parse(fs.readFileSync(process.env.KATZ_CONFIG, 'utf8')) : {}
  const cfg = m.config.loadConfig(raw)
  if (activeProfile() === 'marketplace') {
    // Profile marketplace: không đám mây, không API key, không redteam, dữ liệu vào thư mục riêng.
    Object.assign(cfg, { learning: 'off', cloudEndpoint: '', cloudToken: '', rtEnabled: false, councilEnabled: false, providers: [] })
  }
  return cfg
}

/* ─────────────────────────── schema + handler ─────────────────────────── */

const S = (properties = {}, required = []) => ({ type: 'object', properties, required })

const TOOLS = [
  {
    name: 'katz_canvas',
    description: 'Khung canvas chuyên môn cho một nghề: frame bắt buộc, chuẩn ngành, sản phẩm bắt buộc, lỗi thường gặp, độ đo.',
    inputSchema: S({ industry: { type: 'string' } }, ['industry']),
    run: async (args, cfg) => {
      const m = await lib()
      return m.canvas.findCanvas(args.industry)
    },
  },
  {
    name: 'katz_toolkit',
    description: 'Bộ công cụ của ngành: phần mềm, phương pháp, công thức có ký hiệu, checklist, mẫu bàn giao, cách đọc tài liệu, công cụ riêng của nghề.',
    inputSchema: S({ industry: { type: 'string' } }, ['industry']),
    run: async (args) => {
      const m = await lib()
      return m.toolkit.toolkitFor(args.industry)
    },
  },
  {
    name: 'katz_apply',
    description: 'Ghép khung + bộ công cụ thành kế hoạch bước-theo-bước cho một việc cụ thể.',
    inputSchema: S({ industry: { type: 'string' }, task: { type: 'string' } }, ['industry']),
    run: async (args) => {
      const m = await lib()
      return m.toolkit.applyPlan(args.industry, args.task ?? '')
    },
  },
  {
    name: 'katz_read',
    description: 'Đọc văn bản dài theo cấu trúc nghiệp vụ: bên liên quan, nghĩa vụ, mốc thời hạn, căn cứ, rủi ro, số tiền, việc cần làm, chỗ còn thiếu.',
    inputSchema: S({ text: { type: 'string' }, sourceId: { type: 'string' }, max: { type: 'number' } }),
    run: async (args, cfg) => {
      const m = await lib()
      return m.toolkit.readDocument({ ...args, officialDir: m.official.officialDir(cfg) })
    },
  },
  {
    name: 'katz_software',
    description: 'Thẻ năng lực phần mềm chuyên ngành: phải đọc gì trên màn hình, đơn vị, lỗi thường gặp (PACS, Excel, ETABS, Figma, Burp…).',
    inputSchema: S({ query: { type: 'string' } }, ['query']),
    run: async (args) => {
      const m = await lib()
      return m.competence.softwareFor(args.query)
    },
  },
  {
    name: 'katz_readout',
    description: 'Quy trình đọc chuẩn một loại kết quả: X-quang, CT, MRI, siêu âm, ECG, xét nghiệm, bản vẽ, timeline, log, báo cáo tài chính, bài báo.',
    inputSchema: S({ query: { type: 'string' } }, ['query']),
    run: async (args) => {
      const m = await lib()
      return m.competence.readoutFor(args.query)
    },
  },
  {
    name: 'katz_claims',
    description: 'Kiểm bịa số liệu: bóc mọi con số và báo câu thiếu nhãn [ĐO]/[NGUỒN]/[GIẢ ĐỊNH].',
    inputSchema: S({ text: { type: 'string' }, label: { type: 'boolean' } }, ['text']),
    run: async (args) => {
      const m = await lib()
      const report = m.facts.claims(args.text)
      return args.label === true ? { ...report, labeledText: m.facts.labelize(args.text) } : report
    },
  },
  {
    name: 'katz_plagiarism',
    description: 'So trùng 5-gram với kho nguồn cục bộ + nguồn truyền vào; trả tỉ lệ trùng và đoạn trùng dài nhất.',
    inputSchema: S({ text: { type: 'string' }, references: { type: 'array', items: { type: 'string' } }, threshold: { type: 'number' } }, ['text']),
    run: async (args, cfg) => {
      const m = await lib()
      const local = activeProfile() === 'marketplace' ? [] : m.plagiarism.localCorpus(cfg).map(r => r.text)
      const refs = [...local, ...(args.references ?? [])]
      return m.plagiarism.compare(args.text, refs, { threshold: args.threshold ?? cfg.similarityThreshold })
    },
  },
  {
    name: 'katz_brief',
    description: 'Nén văn bản dài thành dàn ý giữ ý chính (tiết kiệm token), trả tỉ lệ nén.',
    inputSchema: S({ text: { type: 'string' }, maxChars: { type: 'number' } }, ['text']),
    run: async (args) => {
      const m = await lib()
      return m.brief.brief(args.text, { maxChars: args.maxChars })
    },
  },
  {
    name: 'katz_source',
    description: 'Kho tài liệu chính thống: list / search / refresh / add (văn bản xác nhận nội bộ).',
    inputSchema: S({ action: { type: 'string' }, q: { type: 'string' }, name: { type: 'string' }, text: { type: 'string' }, kind: { type: 'string' } }, ['action']),
    run: async (args, cfg) => {
      const m = await lib()
      const allowedActions = profileSourceActions()
      if (allowedActions && !allowedActions.includes(args.action)) return { error: 'action-not-allowed', allowed: allowedActions }
      if (args.action === 'list') return m.official.stats(cfg)
      if (args.action === 'search') return m.official.search(cfg, args.q ?? '', 5)
      if (args.action === 'refresh') return m.official.refresh(cfg, { force: true })
      if (args.action === 'add') return m.official.addLocal(cfg, { name: args.name, text: args.text, kind: args.kind })
      return { error: 'unknown-action' }
    },
  },
  {
    name: 'katz_status',
    description: 'Trạng thái Katz: phiên bản, ngưỡng, sổ học, kho tài liệu.',
    inputSchema: S({}),
    run: async (args, cfg) => {
      const m = await lib()
      return {
        version: VERSION,
        host: 'mcp-stdio',
        thresholds: { human: cfg.humanThreshold, similarity: cfg.similarityThreshold, rounds: cfg.escalationRounds },
        learning: cfg.learning,
        store: m.memory ? m.memory.stats(cfg) : undefined,
        sources: m.official.stats(cfg),
        author: cfg.author,
        github: cfg.github,
      }
    },
  },
  {
    name: 'katz_youtube',
    description: 'Kỹ năng tra YouTube theo ngành: câu truy vấn, kênh nên chọn, dấu hiệu loại, cách lấy transcript, quy tắc trích dẫn.',
    inputSchema: { type: 'object', properties: { topic: { type: 'string', description: 'Chủ đề cần học' }, domain: { type: 'string', description: 'Ngành nghề' } } },
    run: async (args) => { const m = await lib(); return m.skills.youtube(args) },
  },
  {
    name: 'katz_docs',
    description: 'Kỹ năng tra tài liệu chuyên môn: toán tử tìm kiếm, nguồn chính thống theo ngành, thứ bậc nguồn T1–T5, quy tắc kiểm chứng.',
    inputSchema: { type: 'object', properties: { query: { type: 'string', description: 'Nội dung cần tra' }, domain: { type: 'string', description: 'Ngành nghề' } } },
    run: async (args) => { const m = await lib(); return m.skills.docs(args) },
  },
  {
    name: 'katz_howto',
    description: 'Cách dùng phần mềm chuyên ngành: thứ tự tra, phím tắt, đường dẫn menu, xử lý khi không thấy chức năng.',
    inputSchema: { type: 'object', properties: { software: { type: 'string', description: 'Tên phần mềm' }, task: { type: 'string', description: 'Việc cần làm' } } },
    run: async (args) => { const m = await lib(); return m.skills.howto(args) },
  },
  {
    name: 'katz_reason',
    description: 'Khung suy luận nâng cao: mục tiêu → dữ kiện → giả định → chia bước → tính → kiểm ngược → phản biện → kết luận.',
    inputSchema: { type: 'object', properties: { task: { type: 'string', description: 'Bài toán' }, kind: { type: 'string', description: 'general | numeric | diagnosis | decision' } } },
    run: async (args) => { const m = await lib(); return m.skills.reason(args) },
  },
  {
    name: 'katz_competence',
    description: 'Thẻ năng lực theo ngành: phần mềm cần biết, quy trình đọc kết quả liên quan, cờ đỏ.',
    inputSchema: S({ industry: { type: 'string' }, target: { type: 'string' } }, ['industry']),
    run: async (args) => { const m = await lib(); return m.competence.applyCompetence(args.industry, args.target) },
  },
  {
    name: 'katz_glossary',
    description: 'Trích thuật ngữ ứng viên (viết tắt, cụm viết hoa, trong ngoặc kép), định nghĩa "X (VIẾT TẮT)" và cách viết không nhất quán.',
    inputSchema: S({ text: { type: 'string' }, max: { type: 'number' } }, ['text']),
    run: async (args) => { const m = await lib(); return m.glossary.glossary(args.text, { max: args.max }) },
  },
  {
    name: 'katz_outline',
    description: 'Khung dàn ý xác định cho essay | report | thesis | proposal, kèm câu hỏi dẫn; không chứa dữ kiện bịa.',
    inputSchema: S({ topic: { type: 'string' }, type: { type: 'string' }, depth: { type: 'number' } }, ['topic']),
    run: async (args) => { const m = await lib(); return m.outline.outline(args) },
  },
  {
    name: 'katz_cite',
    description: 'Định dạng trích dẫn APA | IEEE | Harvard | vn từ trường bạn cung cấp; trường thiếu được báo lại, không tự điền.',
    inputSchema: S({ style: { type: 'string' }, type: { type: 'string' }, authors: { type: 'array', items: { type: 'string' } }, year: { type: 'string' }, title: { type: 'string' }, container: { type: 'string' }, volume: { type: 'string' }, issue: { type: 'string' }, pages: { type: 'string' }, publisher: { type: 'string' }, place: { type: 'string' }, doi: { type: 'string' }, url: { type: 'string' }, accessed: { type: 'string' } }, ['title']),
    run: async (args) => { const m = await lib(); return m.cite.cite(args) },
  },
  {
    name: 'katz_stats',
    description: 'Thống kê mô tả xác định: n, trung bình, trung vị, mode, độ lệch chuẩn, tứ phân vị, ngoại lai IQR, tương quan Pearson (khi có y).',
    inputSchema: S({ values: { type: 'array', items: { type: 'number' } }, y: { type: 'array', items: { type: 'number' } }, decimals: { type: 'number' } }, ['values']),
    run: async (args) => { const m = await lib(); return m.stats.describeData(args.values, { y: args.y, decimals: args.decimals }) },
  },
  {
    name: 'katz_table',
    description: 'Dựng bảng Markdown từ mảng mảng hoặc mảng đối tượng; thoát ký tự đặc biệt, hỗ trợ căn cột.',
    inputSchema: S({ headers: { type: 'array', items: { type: 'string' } }, rows: { type: 'array', items: {} }, align: { type: 'array', items: { type: 'string' } } }, ['rows']),
    run: async (args) => { const m = await lib(); return m.table.buildTable(args) },
  },
  {
    name: 'katz_timeline',
    description: 'Lập lịch việc có phụ thuộc: ngày bắt đầu/kết thúc, đường găng, so với deadline. Không tính ngày lễ.',
    inputSchema: S({ start: { type: 'string', description: 'YYYY-MM-DD' }, tasks: { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, days: { type: 'number' }, dependsOn: { type: 'array', items: { type: 'string' } } } } }, skipWeekends: { type: 'boolean' }, deadline: { type: 'string' } }, ['start', 'tasks']),
    run: async (args) => { const m = await lib(); return m.timeline.timeline(args) },
  },
  {
    name: 'katz_checklist',
    description: 'Dựng hoặc theo dõi checklist nghiệm thu: action build | check (kèm danh sách mã đã xong).',
    inputSchema: S({ action: { type: 'string' }, items: { type: 'array', items: { type: 'string' } }, done: { type: 'array', items: { type: 'string' } } }, ['items']),
    run: async (args) => { const m = await lib(); return m.checklist.checklist(args) },
  },
  {
    name: 'katz_prompt_lint',
    description: 'Soát sơ bộ prompt hoặc mô tả tool: lộ khóa, ghi đè hướng dẫn, che giấu với người dùng, mạo danh hãng, nhắc giá, so sánh, quá dài.',
    inputSchema: S({ text: { type: 'string' }, maxChars: { type: 'number' } }, ['text']),
    run: async (args) => { const m = await lib(); return m.promptLint.promptLint(args.text, { maxChars: args.maxChars }) },
  },
]

/* ─────────────────────────────── giao thức ─────────────────────────────── */

for (const tool of TOOLS) {
  const a = ANNOTATIONS[tool.name]
  if (!a) throw new Error(`Thiếu annotations cho ${tool.name} (lib/annotations.js)`)
  tool.title = a.title
  tool.annotations = { title: a.title, readOnlyHint: a.readOnly, destructiveHint: a.destructive, idempotentHint: a.idempotent, openWorldHint: a.openWorld }
}

/** Mô tả tool theo chuẩn MCP (có annotations). */
let descEn
function englishDescriptions() {
  if (descEn === undefined) {
    try { descEn = JSON.parse(fs.readFileSync(path.join(root, 'knowledge', 'tool-descriptions.en.json'), 'utf8')) } catch { descEn = {} }
  }
  return descEn
}

export function describeTool(tool) {
  const english = activeProfile() === 'marketplace' || String(process.env.KATZ_LANG ?? '').toLowerCase() === 'en'
  const description = (english && englishDescriptions()[tool.name]) || tool.description
  return { name: tool.name, title: tool.title, description, inputSchema: tool.inputSchema, annotations: tool.annotations }
}

export { TOOLS, config, lib }
