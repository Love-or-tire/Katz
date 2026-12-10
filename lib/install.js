/**
 * Cài Katz cho MỌI AI desktop.
 *
 * Hai kiểu tích hợp:
 *  1. MCP (chuẩn chung): Claude Desktop · Cursor · Windsurf · VS Code · Cline ·
 *     Zed · Continue — ghi thêm một mục `katz` vào cấu hình MCP của app, KHÔNG
 *     sửa mục khác, luôn backup trước khi ghi.
 *  2. Chỉ nhận chỉ dẫn (ChatGPT desktop, Gemini, Copilot…) — không có file cấu
 *     hình MCP: xuất bộ luật ra file + in hướng dẫn dán.
 *
 * Mọi thao tác idempotent: chạy lại chỉ cập nhật đường dẫn node/mcp.js.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const isWin = process.platform === 'win32'
const isMac = process.platform === 'darwin'

function expand(p) {
  let out = p
  out = out.replace(/%([A-Z_]+)%/g, (_m, name) => process.env[name] ?? '')
  out = out.replace(/^~/, os.homedir())
  return out.includes('%') ? '' : path.normalize(out)
}

/** Mở rộng một đoạn đường dẫn có `*` bằng cách đọc thư mục cha. */
function expandWildcard(p) {
  if (!p.includes('*')) return [p]
  const segments = p.split(/[\\/]+/)
  let current = [segments[0].length > 0 ? segments[0] : path.parse(p).root]
  for (let i = 1; i < segments.length; i++) {
    const segment = segments[i]
    const next = []
    for (const base of current) {
      if (!segment.includes('*')) {
        next.push(path.join(base, segment))
        continue
      }
      let entries = []
      try {
        entries = fs.readdirSync(base, { withFileTypes: true })
      } catch {
        continue
      }
      const re = new RegExp(`^${segment.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`)
      for (const entry of entries) {
        if (!entry.isDirectory()) continue
        if (re.test(entry.name)) next.push(path.join(base, entry.name))
      }
    }
    current = next
  }
  return current
}

function candidatePaths(list) {
  const out = []
  for (const raw of list) {
    const expanded = expand(raw)
    if (expanded.length === 0 || expanded.includes('%')) continue
    for (const variant of expandWildcard(expanded)) out.push(variant)
  }
  return out
}

/** Danh mục client desktop + đường dẫn cấu hình theo hệ điều hành. */
export const TARGETS = [
  {
    id: 'claude-desktop',
    name: 'Claude Desktop',
    kind: 'mcpServers',
    files: isWin ? [
      '%LOCALAPPDATA%/Claude-Data/*/claude_desktop_config.json',
      '%APPDATA%/Claude/claude_desktop_config.json',
    ]
      : isMac ? ['~/Library/Application Support/Claude/claude_desktop_config.json']
        : ['~/.config/Claude/claude_desktop_config.json'],
    note: 'Bản Microsoft Store lưu cấu hình trong %LOCALAPPDATA%\\Claude-Data\\<id>\\ — script tự dò. Bản cài thường dùng %APPDATA%\\Claude\\. Nếu dùng Plugin (.zip) thì KHÔNG cần mục mcpServers này.',
  },
  {
    id: 'cursor',
    name: 'Cursor',
    kind: 'mcpServers',
    files: ['~/.cursor/mcp.json'],
    note: 'Cursor → Settings → MCP để xem trạng thái.',
  },
  {
    id: 'windsurf',
    name: 'Windsurf',
    kind: 'mcpServers',
    files: ['~/.codeium/windsurf/mcp_config.json'],
    note: 'Windsurf → Cascade → MCP servers.',
  },
  {
    id: 'vscode',
    name: 'Visual Studio Code',
    kind: 'servers',
    files: isWin ? ['%APPDATA%/Code/User/mcp.json'] : isMac ? ['~/Library/Application Support/Code/User/mcp.json'] : ['~/.config/Code/User/mcp.json'],
    note: 'Cài GitHub Copilot Chat, rồi bật server trong Copilot → MCP.',
  },
  {
    id: 'cline',
    name: 'Cline (VS Code)',
    kind: 'mcpServers',
    files: isWin ? ['%APPDATA%/Code/User/globalStorage/saoudrizwan.claude-dev/settings/cline_mcp_settings.json']
      : isMac ? ['~/Library/Application Support/Code/User/globalStorage/saoudrizwan.claude-dev/settings/cline_mcp_settings.json']
        : ['~/.config/Code/User/globalStorage/saoudrizwan.claude-dev/settings/cline_mcp_settings.json'],
    note: 'Mở Cline → MCP Servers → Refresh.',
  },
  {
    id: 'zed',
    name: 'Zed',
    kind: 'context_servers',
    files: isMac ? ['~/.config/zed/settings.json'] : isWin ? ['%APPDATA%/Zed/settings.json'] : ['~/.config/zed/settings.json'],
    note: 'Zed dùng định dạng context_servers (đã tự chuyển đổi).',
  },
  {
    id: 'continue',
    name: 'Continue (VS Code/JetBrains)',
    kind: 'mcpServers',
    files: ['~/.continue/config.json'],
    note: 'Continue đọc mcpServers từ config.json; nếu bản mới dùng YAML thì chuyển tay.',
  },
  {
    id: 'antigravity',
    name: 'Google Antigravity',
    kind: 'mcpServers',
    files: ['~/.gemini/config/mcp_config.json'],
    note: 'Antigravity đọc ~/.gemini/config/mcp_config.json; mở Antigravity → MCP để thấy katz.',
  },
  {
    id: 'codex',
    name: 'ChatGPT Desktop / Codex',
    kind: 'toml',
    files: ['~/.codex/config.toml'],
    note: 'ChatGPT desktop (OpenAI.Codex) đọc ~/.codex/config.toml mục [mcp_servers.katz]; thoát hẳn app rồi mở lại.',
  },
  {
    id: 'chatgpt-desktop',
    name: 'ChatGPT Desktop',
    kind: 'prompt-only',
    files: [],
    note: 'ChatGPT desktop không đọc file MCP cục bộ: dán bộ luật vào Settings → Personalization → Custom instructions (bản katz.chatgpt-instructions.txt).',
  },
  {
    id: 'gemini-desktop',
    name: 'Gemini Desktop',
    kind: 'prompt-only',
    files: [],
    note: 'Dán bộ luật vào Gems → Instructions, hoặc dùng API system_instruction (bản đầy đủ).',
  },
  {
    id: 'deepseek',
    name: 'DeepSeek (chat + API)',
    kind: 'manual',
    files: [],
    note: 'DeepSeek chat không nạp MCP cục bộ: dùng bản gọn `katz prompt --target compact` làm system prompt khi gọi API DeepSeek, hoặc dán vào ô hướng dẫn của client có hỗ trợ MCP. Muốn dùng đủ tool: chạy máy chủ HTTPS (mcp-http.js) rồi thêm URL đó vào client.',
  },
  {
    id: 'lmstudio',
    name: 'LM Studio / Ollama (local)',
    kind: 'provider-hint',
    files: [],
    note: 'Không cần cài: thêm làm provider hội đồng — LM Studio: http://127.0.0.1:1234/v1 · Ollama: http://127.0.0.1:11434/v1 (apiKey bất kỳ).',
  },
]

/* ─────────────────── Claude Desktop: cài dạng Extension ─────────────────── */

/**
 * Tìm các thư mục userData của Claude Desktop (nơi chứa "Claude Extensions").
 * Windows bản Microsoft Store dùng %LOCALAPPDATA%\\Claude-Data\\<profile>\\,
 * bản cài thường dùng %APPDATA%\\Claude; macOS/Linux dùng thư mục chuẩn.
 * @returns {string[]} danh sách thư mục userData đang tồn tại.
 */
function claudeUserDataDirs() {
  const out = []
  if (isWin) {
    const dataRoot = path.join(process.env.LOCALAPPDATA ?? '', 'Claude-Data')
    try {
      for (const entry of fs.readdirSync(dataRoot, { withFileTypes: true })) {
        if (entry.isDirectory()) out.push(path.join(dataRoot, entry.name))
      }
    } catch {
      // chưa có Claude bản Store
    }
    if (process.env.APPDATA) out.push(path.join(process.env.APPDATA, 'Claude'))
  } else if (isMac) {
    out.push(path.join(os.homedir(), 'Library', 'Application Support', 'Claude'))
  } else {
    out.push(path.join(os.homedir(), '.config', 'Claude'))
  }
  return [...new Set(out)].filter(dir => {
    try {
      return fs.statSync(dir).isDirectory()
    } catch {
      return false
    }
  })
}

/**
 * Cài Katz như Desktop Extension (có icon + tên nhà phát triển trong Claude).
 * Chỉ chép thư mục đã giải nén vào <userData>/Claude Extensions/katz và gỡ
 * entry mcpServers trùng, KHÔNG cần bấm gì trong app.
 * @param {object} options - { sourceDir, dryRun }.
 * @returns {object} kết quả từng profile.
 */
export function installClaudeExtension(options = {}) {
  const { sourceDir, dryRun = false } = options
  if (typeof sourceDir !== 'string' || !fs.existsSync(path.join(sourceDir, 'manifest.json'))) {
    return { ok: false, error: 'source-manifest-missing', sourceDir }
  }
  const results = []
  for (const userData of claudeUserDataDirs()) {
    const target = path.join(userData, 'Claude Extensions', 'katz')
    try {
      if (dryRun) {
        results.push({ userData, target, status: 'would-install' })
        continue
      }
      fs.mkdirSync(path.dirname(target), { recursive: true })
      fs.rmSync(target, { recursive: true, force: true })
      fs.cpSync(sourceDir, target, { recursive: true })
      results.push({ userData, target, status: 'installed' })

      // Gỡ entry mcpServers.katz để Claude không hiện 2 mục trùng.
      const configFile = path.join(userData, 'claude_desktop_config.json')
      if (fs.existsSync(configFile)) {
        const parsed = readJson(configFile)
        if (parsed.ok === true && parsed.value?.mcpServers?.katz !== undefined) {
          if (fs.existsSync(configFile)) backup(configFile)
          delete parsed.value.mcpServers.katz
          fs.writeFileSync(configFile, `${JSON.stringify(parsed.value, null, 2)}\n`, 'utf8')
          results.at(-1).removedDuplicate = true
        }
      }
    } catch (error) {
      results.push({ userData, target, status: 'error', error: String(error?.message ?? error) })
    }
  }
  return { ok: results.some(r => r.status === 'installed' || r.status === 'would-install'), results }
}

/* ─────────────────────────────── cấu hình ─────────────────────────────── */

/** Cấu hình MCP cho một client theo đúng định dạng của nó. */
export function serverEntry(kind, nodePath, mcpPath) {
  if (kind === 'servers') return { type: 'stdio', command: nodePath, args: [mcpPath] }
  if (kind === 'context_servers') return { command: { path: nodePath, args: [mcpPath] } }
  return { command: nodePath, args: [mcpPath], env: {} }
}

function readJson(file) {
  try {
    return { ok: true, value: JSON.parse(fs.readFileSync(file, 'utf8')) }
  } catch (error) {
    if (error?.code === 'ENOENT') return { ok: true, value: {} }
    return { ok: false, error: String(error?.message ?? error) }
  }
}

function backup(file) {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const target = `${file}.katz-backup-${stamp}`
  fs.copyFileSync(file, target)
  return target
}

/**
 * Cài (hoặc gỡ) Katz cho một target.
 * @param {object} target - bản ghi trong TARGETS.
 * @param {object} options - { nodePath, mcpPath, dryRun, uninstall }.
 * @returns {object} kết quả.
 */
/** Khối TOML cho Codex/ChatGPT desktop. */
function tomlBlock(nodePath, mcpPath) {
  return [
    '[mcp_servers.katz]',
    `command = ${JSON.stringify(nodePath)}`,
    `args = [${JSON.stringify(mcpPath)}]`,
    '',
  ].join('\n')
}

/**
 * Ghi/gỡ mục katz trong file TOML (Codex) mà không đụng phần khác.
 * @returns {{status:string, backup?:string}}
 */
function applyToml(file, nodePath, mcpPath, uninstall, dryRun, existed) {
  let text = ''
  try {
    text = fs.readFileSync(file, 'utf8')
  } catch {
    text = ''
  }
  const block = tomlBlock(nodePath, mcpPath)
  const re = /^\[mcp_servers\.katz\][\s\S]*?(?=^\[|\Z)/m
  const has = re.test(text)

  if (uninstall) {
    if (!has) return { status: 'absent' }
    if (dryRun) return { status: 'would-remove' }
    const saved = existed ? backup(file) : undefined
    fs.writeFileSync(file, text.replace(re, '').replace(/\n{3,}/g, '\n\n'), 'utf8')
    return { status: 'removed', backup: saved }
  }

  if (has && text.match(re)[0].trim() === block.trim()) return { status: 'present' }
  if (dryRun) return { status: has ? 'would-update' : 'would-install' }
  const saved = existed ? backup(file) : undefined
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const next = has ? text.replace(re, block) : `${text.trimEnd()}${text.trim().length > 0 ? '\n\n' : ''}${block}`
  fs.writeFileSync(file, next, 'utf8')
  return { status: has ? 'updated' : 'installed', backup: saved }
}

function applyTarget(target, options) {
  const { nodePath, mcpPath, dryRun = false, uninstall = false, create = false } = options
  if (target.kind === 'prompt-only' || target.kind === 'provider-hint') {
    return { id: target.id, name: target.name, status: 'manual', note: target.note }
  }
  const files = candidatePaths(target.files)
  const existing = files.find(file => fs.existsSync(file))
  const file = existing ?? files[0]
  if (file === undefined) return { id: target.id, name: target.name, status: 'unsupported-os' }
  const parentExists = fs.existsSync(path.dirname(file))
  if (!existing && !parentExists && !create) {
    return { id: target.id, name: target.name, status: 'not-installed', file, note: target.note }
  }

  if (target.kind === 'toml') {
    const result = applyToml(file, nodePath, mcpPath, uninstall, dryRun, existing !== undefined && !uninstall)
    return { id: target.id, name: target.name, ...result, file }
  }

  const parsed = existing ? readJson(file) : { ok: true, value: {} }
  if (parsed.ok !== true) return { id: target.id, name: target.name, status: 'error', file, error: parsed.error }

  const data = parsed.value ?? {}
  const key = target.kind
  const current = data[key] ?? {}
  const has = current.katz !== undefined

  if (uninstall) {
    if (!has) return { id: target.id, name: target.name, status: 'absent', file }
    delete current.katz
    data[key] = current
    if (dryRun) return { id: target.id, name: target.name, status: 'would-remove', file }
    const saved = existing ? backup(file) : undefined
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`, 'utf8')
    return { id: target.id, name: target.name, status: 'removed', file, backup: saved }
  }

  const entry = serverEntry(target.kind, nodePath, mcpPath)
  const unchanged = has && JSON.stringify(current.katz) === JSON.stringify(entry)
  if (unchanged) return { id: target.id, name: target.name, status: 'present', file }
  data[key] = { ...current, katz: entry }
  if (dryRun) return { id: target.id, name: target.name, status: has ? 'would-update' : 'would-install', file, entry }
  const saved = existing ? backup(file) : undefined
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`, 'utf8')
  return { id: target.id, name: target.name, status: has ? 'updated' : 'installed', file, backup: saved }
}

/**
 * Quét trạng thái mọi client (không ghi gì).
 * @param {object} options - { nodePath, mcpPath }.
 * @returns {Array<object>} bảng trạng thái.
 */
export function detect(options) {
  return TARGETS.map(target => applyTarget(target, { ...options, dryRun: true }))
}

/**
 * Cài cho nhiều client.
 * @param {object} options - { targets, nodePath, mcpPath, dryRun, uninstall }.
 * @returns {object} tổng hợp.
 */
export function installAll(options) {
  const wanted = Array.isArray(options.targets) && options.targets.length > 0
    ? TARGETS.filter(t => options.targets.includes(t.id))
    : TARGETS
  const results = wanted.map(target => applyTarget(target, options))
  const count = status => results.filter(r => r.status === status).length
  return {
    dryRun: options.dryRun === true,
    uninstall: options.uninstall === true,
    nodePath: options.nodePath,
    mcpPath: options.mcpPath,
    results,
    summary: {
      installed: count('installed'),
      updated: count('updated'),
      present: count('present'),
      removed: count('removed'),
      manual: count('manual'),
      notInstalled: count('not-installed'),
      planned: count('would-install') + count('would-update'),
      errors: count('error'),
    },
  }
}
