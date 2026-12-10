/**
 * Kiểm MCP server (stdio) và bộ cài desktop:
 *  - spawn mcp.js, chạy initialize → tools/list → tools/call 2 tool thật
 *  - cài vào thư mục cấu hình giả (HOME tạm): Claude/Cursor/Windsurf/VS Code/Zed
 *  - kiểm idempotent, không đè mục khác, backup, dry-run, uninstall
 */
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(here, '..')
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'katz-mcp-'))
process.env.DSH_HOME = path.join(home, '.Katz')

/* ───────────── 1. MCP server: giao thức + tool thật ───────────── */

const fakeBin = fs.mkdtempSync(path.join(os.tmpdir(), 'rtbin-'))
fs.writeFileSync(path.join(fakeBin, 'nmap'), '#!/bin/sh\n')
fs.chmodSync(path.join(fakeBin, 'nmap'), 0o755)
process.env.PATH = `${fakeBin}${path.delimiter}${process.env.PATH}`
const child = spawn(process.execPath, [path.join(root, 'mcp.js')], {
  stdio: ['pipe', 'pipe', 'pipe'],
  env: { ...process.env, DSH_HOME: process.env.DSH_HOME },
})

const pending = new Map()
let buffer = ''
let nextId = 1
child.stdout.on('data', chunk => {
  buffer += chunk.toString('utf8')
  let index
  while ((index = buffer.indexOf('\n')) !== -1) {
    const line = buffer.slice(0, index).trim()
    buffer = buffer.slice(index + 1)
    if (line.length === 0) continue
    const message = JSON.parse(line)
    const resolve = pending.get(message.id)
    if (resolve !== undefined) {
      pending.delete(message.id)
      resolve(message)
    }
  }
})
child.stderr.on('data', chunk => process.stderr.write(chunk))

function call(method, params) {
  const id = nextId++
  const request = { jsonrpc: '2.0', id, method, params }
  child.stdin.write(`${JSON.stringify(request)}\n`)
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timeout ${method}`)), 15000)
    pending.set(id, message => {
      clearTimeout(timer)
      resolve(message)
    })
  })
}

const init = await call('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'test', version: '0' } })
assert.equal(init.result.serverInfo.name, 'katz')
assert.ok(init.result.capabilities.tools !== undefined)
assert.ok(init.result.instructions.includes('katz_apply'))

child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })}\n`)

const list = await call('tools/list', {})
const names = list.result.tools.map(t => t.name)
for (const required of ['katz_canvas', 'katz_toolkit', 'katz_apply', 'katz_read', 'katz_audit', 'katz_deai', 'katz_claims', 'katz_export', 'katz_status']) {
  assert.ok(names.includes(required), `thiếu tool ${required}`)
}
// Công tắc: mặc định council + redteam TẮT; bật xong thì tools/list phải có.
assert.equal(names.includes('katz_council'), false, 'council phải tắt mặc định')
const caps = await import('../lib/capabilities.js')
const before = caps.load()
caps.save({ ...before, groups: { ...before.groups, council: true, redteam: true } })
const listOn = await call('tools/list', {})
const namesOn = listOn.result.tools.map(t => t.name)
assert.ok(namesOn.includes('katz_council'), 'bật công tắc council thì phải thấy tool')
assert.ok(namesOn.includes('katz_rt'), 'bật công tắc redteam thì phải thấy tool')
assert.ok(namesOn.length > names.length, 'bật thêm phải nhiều tool hơn')
caps.save(before)
const listOff = await call('tools/list', {})
assert.equal(listOff.result.tools.map(t => t.name).includes('katz_council'), false, 'tắt lại phải mất tool')
assert.ok(list.result.tools.every(t => t.inputSchema.type === 'object'))

const toolResult = await call('tools/call', { name: 'katz_toolkit', arguments: { industry: 'điều dưỡng' } })
assert.equal(toolResult.result.isError, false)
const kit = JSON.parse(toolResult.result.content[0].text)
assert.equal(kit.family, 'health')
assert.ok(kit.formulas.length >= 2 && kit.specificTools.length >= 2)

const auditResult = await call('tools/call', { name: 'katz_audit', arguments: { text: 'Trong thế giới hiện nay, đây là giải pháp toàn diện và rất quan trọng.' } })
const audit = JSON.parse(auditResult.result.content[0].text)
assert.ok(audit.humanScore < 82)

const statusResult = await call('tools/call', { name: 'katz_status', arguments: {} })
const status = JSON.parse(statusResult.result.content[0].text)
assert.equal(status.host, 'mcp-stdio')
assert.equal(status.author, 'Love-or-tire')

const badTool = await call('tools/call', { name: 'khong_ton_tai', arguments: {} })
assert.ok(badTool.error !== undefined)
assert.equal(badTool.error.code, -32602)

child.kill()

/* ───────────── 2. Cài desktop trên HOME giả ───────────── */

const { TARGETS, installAll, detect, serverEntry } = await import('../lib/install.js')
const MCP = path.join(root, 'mcp.js')
const NODE = process.execPath

// Tạo cấu hình có sẵn của Claude Desktop + Cursor (kèm server khác để kiểm không đè).
const claudeDir = process.platform === 'darwin'
  ? path.join(home, 'Library', 'Application Support', 'Claude')
  : process.platform === 'win32' ? path.join(home, 'AppData', 'Roaming', 'Claude') : path.join(home, '.config', 'Claude')
fs.mkdirSync(claudeDir, { recursive: true })
fs.writeFileSync(path.join(claudeDir, 'claude_desktop_config.json'), JSON.stringify({
  mcpServers: { khac: { command: 'node', args: ['/x/y.js'] } },
  globalShortcut: 'Cmd+Space',
}, null, 2), 'utf8')
const cursorDir = path.join(home, '.cursor')
fs.mkdirSync(cursorDir, { recursive: true })
fs.writeFileSync(path.join(cursorDir, 'mcp.json'), JSON.stringify({ mcpServers: {} }, null, 2), 'utf8')

// Vá đường dẫn candidate để dùng HOME tạm (trên macOS dùng ~/Library, Windows dùng %APPDATA%).
const realApply = await import('../lib/install.js')
const originalHome = process.env.HOME
process.env.HOME = home
process.env.USERPROFILE = home
process.env.APPDATA = path.join(home, 'AppData', 'Roaming')
process.env.LOCALAPPDATA = path.join(home, 'AppData', 'Local')
fs.mkdirSync(path.join(home, 'AppData', 'Roaming', 'Claude'), { recursive: true })
fs.copyFileSync(path.join(claudeDir, 'claude_desktop_config.json'), path.join(home, 'AppData', 'Roaming', 'Claude', 'claude_desktop_config.json'))

const dry = installAll({ nodePath: NODE, mcpPath: MCP, dryRun: true, targets: ['claude-desktop', 'cursor'] })
assert.equal(dry.summary.planned >= 1, true, 'phải có kế hoạch cài cho client đã tồn tại')
assert.ok(dry.results.every(r => r.file === undefined || !String(r.status).startsWith('installed')))

const real = installAll({ nodePath: NODE, mcpPath: MCP, targets: ['claude-desktop', 'cursor'] })
const claudeRow = real.results.find(r => r.id === 'claude-desktop')
assert.ok(['installed', 'updated'].includes(claudeRow.status), `Claude phải được cài, nhận ${claudeRow.status}`)
assert.ok(fs.existsSync(claudeRow.file), 'file cấu hình phải tồn tại')
const written = JSON.parse(fs.readFileSync(claudeRow.file, 'utf8'))
assert.ok(written.mcpServers.katz !== undefined, 'phải thêm mục katz')
assert.ok(written.mcpServers.khac !== undefined, 'không được xoá server khác')
assert.equal(written.globalShortcut, 'Cmd+Space', 'không được mất khoá khác')
assert.equal(written.mcpServers.katz.command, NODE)
assert.deepEqual(written.mcpServers.katz.args, [MCP])
assert.ok(claudeRow.backup !== undefined && fs.existsSync(claudeRow.backup), 'phải tạo backup')

// Idempotent: chạy lại → present, không tạo thêm backup.
const again = installAll({ nodePath: NODE, mcpPath: MCP, targets: ['claude-desktop'] })
assert.equal(again.results[0].status, 'present')
assert.equal(again.results[0].backup, undefined)

// Định dạng riêng của VS Code và Zed.
assert.equal(serverEntry('servers', NODE, MCP).type, 'stdio')
const zed = serverEntry('context_servers', NODE, MCP)
assert.equal(zed.command.path, NODE)
assert.ok(Array.isArray(zed.command.args))

// Uninstall: gỡ mục katz nhưng giữ server khác.
const removed = installAll({ nodePath: NODE, mcpPath: MCP, uninstall: true, targets: ['claude-desktop'] })
assert.equal(removed.results[0].status, 'removed')
const afterRemove = JSON.parse(fs.readFileSync(claudeRow.file, 'utf8'))
assert.equal(afterRemove.mcpServers.katz, undefined)
assert.ok(afterRemove.mcpServers.khac !== undefined)
assert.equal(afterRemove.globalShortcut, 'Cmd+Space')

// Client chỉ nhận chỉ dẫn → trạng thái manual, kèm hướng dẫn.
const manual = installAll({ nodePath: NODE, mcpPath: MCP, targets: ['chatgpt-desktop', 'lmstudio'] })
assert.ok(manual.results.every(r => r.status === 'manual'))
assert.ok(manual.results[0].note.includes('Custom instructions'))

// Danh mục phải phủ các client desktop phổ biến.
const ids = TARGETS.map(t => t.id)
for (const id of ['claude-desktop', 'cursor', 'windsurf', 'vscode', 'cline', 'zed', 'chatgpt-desktop', 'gemini-desktop', 'lmstudio']) {
  assert.ok(ids.includes(id), `thiếu target ${id}`)
}

process.env.HOME = originalHome
console.log('mcp+install ok', { tools: names.length, claude: claudeRow.status, manual: manual.summary.manual, targets: TARGETS.length })
