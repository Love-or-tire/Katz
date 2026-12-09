#!/usr/bin/env node
/**
 * CLI cài Katz cho mọi AI desktop.
 *
 *   katz doctor                 xem client nào có trên máy và trạng thái
 *   katz install                cài cho tất cả client phát hiện được
 *   katz install --targets claude-desktop,cursor
 *   katz install --dry-run      chỉ in kế hoạch, không ghi
 *   katz uninstall              gỡ mục katz khỏi mọi cấu hình
 *   katz prompt [--target claude|chatgpt|compact]   xuất bộ luật
 *   katz serve                  chạy MCP server (stdio) — dùng khi tự cấu hình
 */
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { TARGETS, detect, installAll, installClaudeExtension } from '../lib/install.js'
import readline from 'node:readline'
import { version } from '../lib/version.js'
import { startPanel, scanMatrix } from '../lib/panel.js'
import { describe as capsDescribe } from '../lib/capabilities.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.dirname(here)
const MCP = path.join(root, 'mcp.js')
const NODE = resolveNode()

/**
 * Chọn node "bền" để ghi vào cấu hình client: ưu tiên KATZ_NODE, rồi node
 * trong PATH (sống độc lập với runtime của harness), cuối cùng là node đang chạy.
 * @returns {string} đường dẫn node tuyệt đối.
 */
function resolveNode() {
  if (typeof process.env.KATZ_NODE === 'string' && process.env.KATZ_NODE.length > 0) return process.env.KATZ_NODE
  const exe = process.platform === 'win32' ? 'node.exe' : 'node'
  for (const dir of (process.env.PATH ?? '').split(path.delimiter)) {
    if (dir.length === 0) continue
    const candidate = path.join(dir, exe)
    try {
      if (fs.existsSync(candidate) && !candidate.includes(`${path.sep}Katz-runtimes${path.sep}`)) return candidate
    } catch {
      // bỏ qua đường dẫn lỗi
    }
  }
  return process.execPath
}

function parseArgs(argv) {
  const args = { _: [] }
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i]
    if (token.startsWith('--')) {
      const key = token.slice(2)
      const next = argv[i + 1]
      if (next !== undefined && !next.startsWith('--')) {
        args[key] = next
        i += 1
      } else {
        args[key] = true
      }
    } else {
      args._.push(token)
    }
  }
  return args
}

function printTable(rows) {
  const width = Math.max(18, ...rows.map(r => r.name.length)) + 2
  for (const row of rows) {
    const status = String(row.status).padEnd(14)
    console.log(`  ${row.name.padEnd(width)}${status}${row.file ?? row.note ?? ''}`)
  }
}

function doctor(args = {}) {
  const rows = detect({ nodePath: NODE, mcpPath: MCP })
  if (args.json === true) {
    console.log(JSON.stringify({
      version: version(),
      node: NODE,
      mcp: MCP,
      rows,
      ready: rows.filter(r => ['installed', 'updated', 'present', 'would-install', 'would-update'].includes(r.status)).length,
    }))
    return
  }
  console.log(`Katz ${version()} · node ${NODE}`)
  console.log(`MCP server: ${MCP}`)
  printTable(rows)
  const ready = rows.filter(r => ['installed', 'updated', 'present', 'would-install', 'would-update'].includes(r.status)).length
  console.log(`\n${ready}/${rows.length} client dùng được Katz ngay. Cài: katz install`)
}

function install(args) {
  const report = installAll({
    targets: typeof args.targets === 'string' ? args.targets.split(',').map(s => s.trim()).filter(Boolean) : undefined,
    nodePath: NODE,
    mcpPath: MCP,
    dryRun: args['dry-run'] === true,
    uninstall: args.uninstall === true,
    create: args.force === true,
  })
  console.log(report.dryRun ? 'KẾ HOẠCH (chưa ghi gì):' : report.uninstall ? 'ĐÃ GỠ:' : 'ĐÃ CÀI:')
  printTable(report.results)
  const s = report.summary
  console.log(`\ncài mới ${s.installed} · cập nhật ${s.updated} · đã có ${s.present} · gỡ ${s.removed} · cần làm tay ${s.manual} · chưa cài app ${s.notInstalled} · dự kiến ${s.planned} · lỗi ${s.errors}`)
  const manual = report.results.filter(r => r.status === 'manual')
  if (manual.length > 0) {
    console.log('\nClient chỉ nhận chỉ dẫn (không có MCP cục bộ):')
    for (const row of manual) console.log(`  · ${row.name}: ${row.note}`)
    console.log('  → chạy: katz prompt --target chatgpt  (rồi dán vào Custom instructions)')
  }
  if (report.results.some(r => r.backup)) {
    console.log('\nBản sao lưu đã tạo cạnh file cấu hình (đuôi .katz-backup-*).')
  }
  if (!report.dryRun && args.uninstall !== true) {
    const ext = installClaudeExtension({ sourceDir: path.join(root, 'dist', 'katz-dxt'), dryRun: args['dry-run'] === true })
    if (ext.ok) {
      for (const row of ext.results) {
        console.log(`Extension Claude: ${row.status} -> ${row.target}${row.removedDuplicate ? ' (đã bỏ entry mcpServers trùng)' : ''}`)
      }
      console.log('Claude sẽ hiện Katz có ICON + "Của Love-or-tire" (thoát hẳn Claude rồi mở lại).')
    } else if (ext.error === 'source-manifest-missing') {
      console.log('Chưa có dist/katz-dxt — chạy: node scripts/build-claude-plugin.mjs')
    }
  }
  if (!report.dryRun && (s.installed > 0 || s.updated > 0)) {
    console.log('Mở lại (thoát hẳn) ứng dụng AI để nó nạp MCP server.')
  }
}

async function prompt(args) {
  const { pack } = await import('../lib/export.js')
  const markdown = fs.readFileSync(path.join(root, 'katz.prompt.md'), 'utf8')
  const packed = pack({ markdown, persona: 'Katz', author: 'Love-or-tire', version: version(), target: args.target ?? 'any' })
  if (args.out === true) {
    console.log(packed.variants.full.file)
    return
  }
  console.log(packed.text)
  console.log(`\n-- ${packed.chars} ký tự, ~${packed.tokensEstimate} token · bản đầy đủ: ${packed.variants.full.file}`)
}

/** Bảng tích chọn app AI ngay trong terminal (mặc định khi gọi `npx katz-mcp`). */
async function installTui() {
  const rows = detect({ nodePath: process.execPath, mcpPath: path.join(root, 'mcp.js') })
  const pick = rows.map(row => ({ row, on: String(row.status) === 'present' }))
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
  const ask = question => new Promise(resolve => rl.question(question, resolve))
  for (;;) {
    console.log('\nKatz — chọn app AI để cài (gõ số để bật/tắt, Enter = cài, a = tất cả, q = thoát)\n')
    pick.forEach((item, index) => {
      console.log(`  ${String(index + 1).padStart(2)}. ${item.on ? '[x]' : '[ ]'} ${String(item.row.name).padEnd(30)} ${item.row.status}`)
    })
    const answer = (await ask('\n> ')).trim().toLowerCase()
    if (answer === 'q') { rl.close(); console.log('Thoát.'); return }
    if (answer === '') break
    if (answer === 'a') { pick.forEach(item => { item.on = true }); continue }
    for (const n of answer.split(/[^0-9]+/).filter(Boolean).map(Number)) {
      if (pick[n - 1]) pick[n - 1].on = !pick[n - 1].on
    }
  }
  rl.close()
  const targets = pick.filter(item => item.on && item.row.status !== 'manual').map(item => item.row.id)
  if (targets.length === 0) { console.log('Không chọn app nào.'); return }
  const report = installAll({ nodePath: process.execPath, mcpPath: path.join(root, 'mcp.js'), targets, force: true })
  const s = report.summary
  console.log(`\nXong: cài ${s.installed} · cập nhật ${s.updated} · đã có ${s.present} · lỗi ${s.failed}`)
  const ext = installClaudeExtension({ sourceDir: path.join(root, 'dist', 'katz-dxt') })
  if (ext.ok) console.log(`Claude extension (icon + Love-or-tire): ${ext.results.map(r => r.status).join(', ')}`)
  console.log('Mở lại app AI để nạp Katz. Công tắc: npx katz-mcp panel')
}
function serve() {
  import(path.join(root, 'mcp.js')).catch(error => {
    console.error(String(error?.message ?? error))
    process.exitCode = 1
  })
}

const args = parseArgs(process.argv.slice(2))
const command = args._[0] ?? 'menu'

switch (command) {
  case 'menu':
    installTui().catch(error => { console.error(String(error?.message ?? error)); process.exitCode = 1 })
    break
  case 'doctor':
  case 'list':
    doctor(args)
    break
  case 'install':
    install(args)
    break
  case 'uninstall':
    install({ ...args, uninstall: true })
    break
  case 'panel': {
    const { startPanel } = await import('../lib/panel.js')
    const port = Number.isFinite(Number(args.port)) ? Number(args.port) : 7801
    const panel = await startPanel({ port, open: args['no-open'] !== true })
    console.log('Katz panel: ' + panel.url)
    break
  }
  case 'caps': {
    const { describe } = await import('../lib/capabilities.js')
    const seen = describe()
    for (const group of seen.groups) console.log('  [' + (group.on ? 'x' : ' ') + '] ' + group.label.padEnd(26) + ' ' + group.tools.join(', '))
    console.log('\n' + seen.enabledTools.length + '/' + seen.totalTools + ' tool đang bật')
    break
  }
  case 'scan': {
    const { scanMatrix } = await import('../lib/panel.js')
    for (const row of scanMatrix()) console.log('  ' + String(row.name).padEnd(28) + ' ' + String(row.status).padEnd(15) + ' ' + (row.hasUi ? 'CÓ UI' : 'không') + '  ' + row.where)
    break
  }
  case 'prompt': {
    const { pack } = await import('../lib/export.js')
    console.log(pack({ markdown: true, target: args.target ?? 'any' }))
    break
  }
  case 'targets':
    for (const target of TARGETS) console.log('  ' + String(target.id).padEnd(22) + ' ' + target.name)
    break
  case 'serve':
    serve()
    break
  default:
    console.log('Dùng: katz | doctor | panel | caps | scan | install | uninstall | prompt | serve | targets')
    process.exitCode = 1
}