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
import { switchStage } from './orchestrator.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(here, '..')
export { PKG_VERSION, root }

/* Nạp lười các module dùng chung (tránh khởi động chậm khi client chỉ ping). */
const mods = {}
async function lib() {
  if (mods.ready) return mods
  mods.audit = await import('./audit.js')
  mods.deai = await import('./deai.js')
  mods.facts = await import('./facts.js')
  mods.plagiarism = await import('./plagiarism.js')
  mods.escalate = await import('./escalate.js')
  mods.brief = await import('./brief.js')
  mods.canvas = await import('./canvas.js')
  mods.toolkit = await import('./toolkit.js')
  mods.competence = await import('./competence.js')
  mods.official = await import('./official.js')
  mods.memory = await import('./memory.js')
  mods.council = await import('./council.js')
  mods.providers = await import('./providers.js')
  mods.redteam = await import('./redteam.js')
  mods.skills = await import('./skills.js')
  mods.export = await import('./export.js')
  mods.config = await import('./config.js')
  mods.ready = true
  return mods
}

/** Cấu hình đọc từ đĩa (cùng thư mục với plugin Katz) + biến môi trường. */
async function config() {
  const m = await lib()
  const raw = process.env.KATZ_CONFIG ? JSON.parse(fs.readFileSync(process.env.KATZ_CONFIG, 'utf8')) : {}
  return m.config.loadConfig(raw)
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
    name: 'katz_audit',
    description: 'Chấm văn bản theo bộ dò văn AI: điểm giống người 0–100, từng chỗ cần sửa, nhịp câu, cấu trúc, dấu hiệu bịa số liệu.',
    inputSchema: S({ text: { type: 'string' }, threshold: { type: 'number' } }, ['text']),
    run: async (args, cfg) => {
      const m = await lib()
      const report = m.audit.audit(args.text, { threshold: args.threshold ?? cfg.humanThreshold })
      return {
        humanScore: report.humanScore,
        verdict: report.verdict,
        topFixes: report.topFixes,
        flags: report.flags.map(f => ({ id: f.id, kind: f.kind, count: f.count, weight: f.weight, fix: f.fix })),
        rhythm: { mean: report.rhythm.mean, sd: report.rhythm.sd },
        hasProduct: report.structure.hasProduct,
      }
    },
  },
  {
    name: 'katz_deai',
    description: 'Sửa cơ học văn AI: xoá câu meta/từ chối/hy vọng, thay cụm sáo rỗng, hạ gạch dài; giữ code block; không giao bản tệ hơn.',
    inputSchema: S({ text: { type: 'string' }, threshold: { type: 'number' } }, ['text']),
    run: async (args, cfg) => {
      const m = await lib()
      return m.deai.deai(args.text, { threshold: args.threshold ?? cfg.humanThreshold })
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
      const refs = [...m.plagiarism.localCorpus(cfg).map(r => r.text), ...(args.references ?? [])]
      return m.plagiarism.compare(args.text, refs, { threshold: args.threshold ?? cfg.similarityThreshold })
    },
  },
  {
    name: 'katz_escalate',
    description: 'Một vòng tự leo thang debug: chấm 2 cổng (văn phong + trùng lặp), trả ĐÚNG MỘT biến cần đổi và lịch sử đã thử.',
    inputSchema: S({ text: { type: 'string' }, key: { type: 'string' }, reset: { type: 'boolean' } }, ['text']),
    run: async (args, cfg) => {
      const m = await lib()
      return m.escalate.escalateStep(cfg, args)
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
      if (args.action === 'list') return m.official.stats(cfg)
      if (args.action === 'search') return m.official.search(cfg, args.q ?? '', 5)
      if (args.action === 'refresh') return m.official.refresh(cfg, { force: true })
      if (args.action === 'add') return m.official.addLocal(cfg, { name: args.name, text: args.text, kind: args.kind })
      return { error: 'unknown-action' }
    },
  },
  {
    name: 'katz_learn',
    description: 'Ghi một tri thức vào sổ học (lọc PII, lưu cục bộ, đẩy đám mây nếu bật).',
    inputSchema: S({ kind: { type: 'string' }, prompt: { type: 'string' }, answer: { type: 'string' }, industry: { type: 'string' }, outcome: { type: 'string' } }, ['kind']),
    run: async (args, cfg) => {
      const m = await lib()
      return m.memory.record(cfg, args)
    },
  },
  {
    name: 'katz_recall',
    description: 'Tra lại tri thức đã học trong sổ Katz.',
    inputSchema: S({ q: { type: 'string' }, k: { type: 'number' } }, ['q']),
    run: async (args, cfg) => {
      const m = await lib()
      return m.memory.recall(cfg, args.q, args.k ?? 5)
    },
  },
  {
    name: 'katz_council',
    description: 'Hỏi song song nhiều nhà cung cấp AI, chấm điểm + phản biện chéo, giữ bản tốt nhất rồi hoàn thiện.',
    inputSchema: S({ question: { type: 'string' }, candidates: { type: 'number' }, criticize: { type: 'boolean' }, refine: { type: 'boolean' } }, ['question']),
    run: async (args, cfg) => {
      const m = await lib()
      const markdown = [
        `# ${cfg.personaName ?? 'Katz'} — LÕI SẢN PHẨM ĐA NGÀNH`,
        'Trả lời tiếng Việt, mở bằng sản phẩm, không dẫn nhập. Mọi con số phải có nhãn [ĐO] / [NGUỒN: tên + năm] / [GIẢ ĐỊNH].',
      ].join('\n')
      return m.council.council(cfg, { ...args, system: markdown })
    },
  },
  {
    name: 'katz_pipeline',
    description: 'Điều phối bật/tắt tool theo 3 chặng execute -> verify -> polish -> idle dựa trên từ điển ý định. autoApply: true để ghi cấu hình.',
    inputSchema: S({ query: { type: 'string' }, stage: { type: 'string' }, autoApply: { type: 'boolean' } }),
    run: async args => switchStage(args),
  },
  {
    name: 'katz_export',
    description: 'Xuất bộ luật Katz cho AI khác (any / claude / chatgpt / compact).',
    inputSchema: S({ target: { type: 'string' } }),
    run: async (args, cfg) => {
      const m = await lib()
      const markdown = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), 'katz.prompt.md'), 'utf8')
      return m.export.pack({ markdown, persona: cfg.personaName ?? 'Katz', author: cfg.author, version: VERSION, target: args.target ?? 'any' })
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
        store: m.memory.stats(cfg),
        sources: m.official.stats(cfg),
        author: cfg.author,
        github: cfg.github,
      }
    },
  },
  {
    name: 'katz_rt',
    description: 'Tiện ích redteam (chỉ chạy khi bật rtEnabled): scope, wordlist, js, triage, payload, compare, hash.',
    inputSchema: S({ action: { type: 'string' }, target: { type: 'string' }, text: { type: 'string' }, seeds: { type: 'array', items: { type: 'string' } }, kind: { type: 'string' }, payload: { type: 'string' }, a: { type: 'string' }, b: { type: 'string' }, hash: { type: 'string' } }, ['action']),
    run: async (args, cfg) => {
      const m = await lib()
      if (cfg.rtEnabled !== true) return { error: 'module-disabled', hint: 'Bật rtEnabled trong config để dùng.' }
      const rt = m.redteam
      switch (args.action) {
        case 'scope': return rt.checkTarget(cfg, args.target ?? '')
        case 'wordlist': return rt.wordlist({ seeds: args.seeds, kind: args.kind })
        case 'js': return rt.extractFromJs(args.text ?? '')
        case 'triage': return rt.triage(args.text ?? '')
        case 'payload': return rt.payloadVariants({ payload: args.payload, kind: args.kind })
        case 'compare': return rt.compareResponses({ a: args.a, b: args.b })
        case 'hash': return rt.identifyHash(args.hash ?? '')
        default: return { error: 'unknown-action' }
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
]

/* ─────────────────────────────── giao thức ─────────────────────────────── */

export { TOOLS, config, lib }
