/**
 * Bảng điều khiển Katz — chạy localhost, mở bằng trình duyệt nên app AI nào cũng
 * dùng được. Có: danh mục 8 nhóm chức năng + công tắc bật/tắt, bảng app phát hiện
 * được kèm nút Cài/Gỡ, và nút xuất bộ luật.
 */
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { GROUPS, load as loadCaps, save as saveCaps, describe, enabledTools } from './capabilities.js'
import { detect, installAll, installClaudeExtension } from './install.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(here, '..')

function json(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(JSON.stringify(payload))
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', chunk => {
      size += chunk.length
      if (size > 1024 * 200) reject(new Error('body too large'))
      else chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

const PAGE = `<!doctype html><html lang="vi"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Katz — bảng điều khiển</title>
<style>
:root{color-scheme:dark}
*{box-sizing:border-box}
body{margin:0;font:14px/1.55 system-ui,Segoe UI,Roboto,sans-serif;background:#14131a;color:#e9e7ef}
header{padding:18px 22px;border-bottom:1px solid #2a2836;display:flex;gap:14px;align-items:center}
header img{width:44px;height:44px;border-radius:10px}
h1{font-size:17px;margin:0}
.sub{color:#9a97a8;font-size:12.5px}
main{max-width:1000px;margin:0 auto;padding:22px}
h2{font-size:13px;text-transform:uppercase;letter-spacing:.06em;color:#9a97a8;margin:26px 0 10px}
.card{border:1px solid #2a2836;border-radius:12px;overflow:hidden;background:#191823}
.row{display:flex;gap:14px;align-items:center;padding:12px 16px;border-top:1px solid #232130}
.row:first-child{border-top:0}
.row .txt{flex:1}
.row .name{font-weight:600}
.row .desc{color:#9a97a8;font-size:12.5px;margin-top:2px}
.row .tools{color:#6f6c80;font-size:11.5px;margin-top:3px;font-family:ui-monospace,Consolas,monospace}
.sw{position:relative;width:46px;height:26px;flex:none}
.sw input{opacity:0;width:100%;height:100%;margin:0;cursor:pointer}
.sw span{position:absolute;inset:0;background:#3a3746;border-radius:99px;transition:.15s;pointer-events:none}
.sw span:after{content:"";position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:.15s}
.sw input:checked+span{background:#e0789c}
.sw input:checked+span:after{transform:translateX(20px)}
table{width:100%;border-collapse:collapse;font-size:13px}
td,th{padding:9px 12px;border-top:1px solid #232130;text-align:left}
th{color:#9a97a8;font-weight:500;font-size:12px}
.badge{font-size:11px;padding:2px 8px;border-radius:99px;border:1px solid #3a3746;color:#b7b4c6}
.b-ok{border-color:#2f6f4f;color:#7ddcaa}
.b-no{border-color:#4a3a3a;color:#c79a9a}
button{font:inherit;border-radius:8px;border:1px solid #3a3746;background:#232130;color:#e9e7ef;padding:6px 12px;cursor:pointer}
button:hover{background:#2a2836}
button.primary{background:#e0789c;color:#191823;border-color:#e0789c;font-weight:600}
.bar{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}
pre{background:#111018;border:1px solid #232130;border-radius:10px;padding:12px;overflow:auto;font-size:12px;max-height:240px}
footer{color:#6f6c80;font-size:12px;padding:24px 22px;text-align:center}
</style></head><body>
<header>
  <img src="/icon.png" alt="">
  <div><h1>Katz — bảng điều khiển</h1>
  <div class="sub">Bật/tắt chức năng cho <b>mọi app AI</b> trên máy · tác giả Love-or-tire · v__VERSION__</div></div>
</header>
<main>
  <h2>Chức năng &amp; công tắc</h2>
  <div class="card" id="groups"></div>
  <div class="bar">
    <button class="primary" id="save">Lưu công tắc</button>
    <button id="allon">Bật tất cả</button>
    <button id="coreonly">Chỉ lõi + đọc + viết</button>
    <span class="sub" id="hint"></span>
  </div>

  <h2>App AI tìm thấy trên máy</h2>
  <div class="card"><table id="apps"><thead><tr><th>App</th><th>Trạng thái</th><th>Đường dẫn</th></tr></thead><tbody></tbody></table></div>
  <div class="bar">
    <button class="primary" id="install">Cài cho app đang bật</button>
    <button id="uninstall">Gỡ khỏi tất cả</button>
    <button id="refresh">Quét lại</button>
  </div>

  <h2>Nhật ký</h2>
  <pre id="log">Sẵn sàng.</pre>
  <footer>Tác giả: Love-or-tire · github.com/Love-or-tire/Katz</footer>
</main>
<script>
const log = (m) => { const el = document.getElementById('log'); el.textContent += '\\n' + m; el.scrollTop = el.scrollHeight }
let state
async function get(p){ return (await fetch(p, {credentials:'same-origin'})).json() }
async function post(p, body){ return (await fetch(p, {method:'POST', headers:{'Content-Type':'application/json'}, credentials:'same-origin', body: JSON.stringify(body||{})})).json() }

function renderGroups(){
  const wrap = document.getElementById('groups')
  wrap.innerHTML = ''
  for (const g of state.groups){
    const row = document.createElement('label')
    row.className = 'row'
    row.innerHTML = '<div class="txt"><div class="name">'+g.label+'</div><div class="desc">'+g.description+
      '</div><div class="tools">'+g.tools.join(' · ')+'</div></div>'
    const sw = document.createElement('span'); sw.className='sw'
    const input = document.createElement('input'); input.type='checkbox'; input.checked=g.on; input.dataset.id=g.id
    sw.appendChild(input); const knob=document.createElement('span'); sw.appendChild(knob)
    row.appendChild(sw); wrap.appendChild(row)
  }
  document.getElementById('hint').textContent = state.enabledTools.length + '/' + state.totalTools + ' tool đang bật'
}
function renderApps(rows){
  const tb = document.querySelector('#apps tbody'); tb.innerHTML=''
  for (const r of rows){
    const tr = document.createElement('tr')
    const ok = ['installed','updated','present','would-install','would-update'].includes(r.status)
    const manual = r.status === 'manual'
    tr.innerHTML = '<td>'+r.name+'</td><td><span class="badge '+(ok?'b-ok':(manual?'':'b-no'))+'">'+r.status+'</span></td>'
      + '<td class="sub">'+(r.file || r.note || '')+'</td>'
    tb.appendChild(tr)
  }
}
async function load(){
  state = await get('/api/state')
  renderGroups()
  const apps = await get('/api/apps')
  renderApps(apps.rows)
}
document.getElementById('save').onclick = async () => {
  const groups = {}
  document.querySelectorAll('.sw input').forEach(i => { groups[i.dataset.id] = i.checked })
  const res = await post('/api/groups', { groups })
  log('Đã lưu công tắc. Tool đang bật: ' + res.enabledTools.length)
  await load()
}
document.getElementById('allon').onclick = () => document.querySelectorAll('.sw input').forEach(i => i.checked = true)
document.getElementById('coreonly').onclick = () => document.querySelectorAll('.sw input').forEach(i => {
  i.checked = ['core','industry','read','writing','memory','sources'].includes(i.dataset.id)
})
document.getElementById('install').onclick = async () => {
  const json = await post('/api/install', {})
  log('Cài: ' + JSON.stringify(json.summary))
  for (const r of json.results) if (r.status !== 'not-installed') log('  ' + r.name + ' → ' + r.status)
  if (json.claudeExtension?.ok) log('Extension Claude: đã chép vào ' + json.claudeExtension.results.length + ' profile')
  await load()
}
document.getElementById('uninstall').onclick = async () => {
  const json = await post('/api/uninstall', {})
  log('Gỡ: ' + JSON.stringify(json.summary))
  await load()
}
document.getElementById('refresh').onclick = load
load().then(() => log('Bảng điều khiển sẵn sàng. Bật/tắt rồi bấm Lưu công tắc.'))
</script></body></html>`

/**
 * Chạy bảng điều khiển.
 * @param {object} options - { port, open }.
 * @returns {Promise<{server: object, port: number, url: string}>}
 */
export async function startPanel(options = {}) {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
  const html = PAGE.replace('__VERSION__', pkg.version)
  const port = Number.isFinite(options.port) ? options.port : 7801

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1')
    try {
      if (url.pathname === '/' || url.pathname === '/index.html') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
        res.end(html)
        return
      }
      if (url.pathname === '/icon.png') {
        res.writeHead(200, { 'Content-Type': 'image/png' })
        res.end(fs.readFileSync(path.join(root, 'icon.png')))
        return
      }
      if (url.pathname === '/api/state') return json(res, 200, describe(loadCaps()))
      if (url.pathname === '/api/apps') {
        return json(res, 200, { rows: detect({ nodePath: process.execPath, mcpPath: path.join(root, 'mcp.js') }) })
      }
      if (url.pathname === '/api/groups' && req.method === 'POST') {
        const body = JSON.parse(await readBody(req))
        const next = saveCaps({ ...loadCaps(), groups: { ...loadCaps().groups, ...(body.groups ?? {}) } })
        const tools = enabledTools(next)
        return json(res, 200, { ok: true, enabledTools: tools, groups: next.groups })
      }
      if (url.pathname === '/api/install' && req.method === 'POST') {
        const report = installAll({ nodePath: process.execPath, mcpPath: path.join(root, 'mcp.js'), create: true })
        const claudeExtension = installClaudeExtension({ sourceDir: path.join(root, 'dist', 'katz-dxt') })
        return json(res, 200, { ok: true, ...report, claudeExtension })
      }
      if (url.pathname === '/api/uninstall' && req.method === 'POST') {
        const report = installAll({ nodePath: process.execPath, mcpPath: path.join(root, 'mcp.js'), uninstall: true })
        return json(res, 200, { ok: true, ...report })
      }
      json(res, 404, { ok: false, error: 'not-found' })
    } catch (error) {
      json(res, 500, { ok: false, error: String(error?.message ?? error) })
    }
  })

  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, '127.0.0.1', resolve)
  })
  const finalPort = server.address().port
  const address = `http://127.0.0.1:${finalPort}`
  if (options.open !== false) {
    const { spawn } = await import('node:child_process')
    const cmd = process.platform === 'win32' ? 'cmd' : process.platform === 'darwin' ? 'open' : 'xdg-open'
    const args = process.platform === 'win32' ? ['/c', 'start', '', address] : [address]
    try {
      spawn(cmd, args, { detached: true, stdio: 'ignore' }).unref()
    } catch {
      // không mở được trình duyệt thì vẫn chạy server
    }
  }
  return { server, port: finalPort, url: address }
}

/** Bảng "app nào hiện bảng tích" để in ra CLI. */
export function scanMatrix() {
  const rows = detect({ nodePath: process.execPath, mcpPath: path.join(root, 'mcp.js') })
  const ui = {
    'claude-desktop': 'Settings → Plugin (thẻ có icon) + trang Quyền',
    cursor: 'Settings → MCP (danh sách + bật/tắt)',
    windsurf: 'Cascade → MCP servers',
    vscode: 'Copilot Chat → Tools/MCP',
    cline: 'Cline → MCP Servers',
    zed: 'Agent Panel → Context servers',
    continue: 'Continue → Tools',
    antigravity: 'Antigravity → MCP (danh sách)',
    codex: 'ChatGPT/Codex → Settings → MCP servers',
    'chatgpt-desktop': 'không có MCP cục bộ (dán bộ luật)',
    'gemini-desktop': 'không có MCP cục bộ (dán bộ luật)',
    lmstudio: 'không cần — dùng làm provider hội đồng',
  }
  return rows.map(row => ({
    id: row.id,
    name: row.name,
    status: row.status,
    hasUi: !['prompt-only', 'provider-hint'].includes(String(row.status)) && ui[row.id] !== undefined,
    where: ui[row.id] ?? '—',
    file: row.file,
  }))
}
