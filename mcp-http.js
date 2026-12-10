/**
 * MCP server qua HTTP (Streamable HTTP, không state) — dùng cho các app AI chỉ
 * nhận "remote MCP": ChatGPT apps/connectors, Claude web connector, hoặc khi
 * muốn host trên VPS/Cloudflare để mọi máy trỏ vào một URL.
 *
 *   node mcp-http.js            # mặc định http://127.0.0.1:8787/mcp
 *   PORT=8787 node mcp-http.js
 *
 * Endpoint:
 *   POST /mcp     JSON-RPC 2.0 (một hoặc nhiều message)
 *   GET  /health  {ok, name, version, tools}
 */
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { TOOLS, PKG_VERSION, config, describeTool } from './lib/mcp-core.js'
import { activeProfile } from './lib/profile.js'
import { enabledTools, load as loadCaps } from './lib/capabilities.js'

const PORT = Number(process.env.PORT ?? 8787)
const HOST = process.env.HOST ?? '127.0.0.1'
const ROOT = path.dirname(fileURLToPath(import.meta.url))
const MAX_BODY = 1024 * 1024
const RATE_LIMIT = Number(process.env.KATZ_RATE_LIMIT ?? 120) // yêu cầu / phút / IP
const CORS_ORIGINS = String(process.env.KATZ_CORS_ORIGINS ?? '').split(',').map(s => s.trim()).filter(Boolean)
const hits = new Map()

/** Giới hạn tốc độ theo IP (cửa sổ cố định 60 giây). */
function rateLimited(ip) {
  const now = Date.now()
  const slot = hits.get(ip)
  if (!slot || now - slot.start >= 60000) { hits.set(ip, { start: now, n: 1 }); return false }
  slot.n += 1
  return slot.n > RATE_LIMIT
}
setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (now - v.start >= 60000) hits.delete(k) }, 60000).unref()

function clientIp(req) {
  const fwd = String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim()
  return process.env.KATZ_TRUST_PROXY === '1' && fwd ? fwd : req.socket.remoteAddress ?? 'unknown'
}

function allowedTools() {
  const allowed = new Set(enabledTools(loadCaps()))
  return TOOLS.filter(tool => allowed.has(tool.name))
}

function textContent(value) {
  return [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value, null, 2) }]
}

/** Xử lý một JSON-RPC message, trả về response object (hoặc null với notification). */
async function handleMessage(message) {
  const { id, method, params } = message ?? {}
  const result = (payload) => ({ jsonrpc: '2.0', id, result: payload })
  const error = (code, msg) => ({ jsonrpc: '2.0', id, error: { code, message: msg } })

  if (id === undefined) return null
  switch (method) {
    case 'initialize':
      return result({
        protocolVersion: params?.protocolVersion ?? '2024-11-05',
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'katz', version: PKG_VERSION },
        instructions: 'Katz: gọi katz_apply trước khi làm việc chuyên môn, katz_read trước khi kết luận từ tài liệu, katz_audit/katz_claims trước khi xuất bản viết.',
      })
    case 'ping':
      return result({})
    case 'tools/list':
      return result({ tools: allowedTools().map(describeTool) })
    case 'tools/call': {
      const name = params?.name
      const tool = TOOLS.find(entry => entry.name === name)
      if (tool === undefined) return error(-32602, `unknown tool: ${name}`)
      if (!allowedTools().some(entry => entry.name === name)) {
        return result({ content: textContent({ error: 'group-disabled', tool: name, hint: 'Bật trong bảng điều khiển: node bin/katz.js panel' }), isError: true })
      }
      try {
        const cfg = await config()
        const value = await tool.run(params?.arguments ?? {}, cfg)
        return result({ content: textContent(value), isError: typeof value?.error === 'string' })
      } catch (err) {
        return result({ content: textContent({ error: String(err?.message ?? err) }), isError: true })
      }
    }
    case 'resources/list':
      return result({ resources: [] })
    case 'prompts/list':
      return result({ prompts: [] })
    default:
      return error(-32601, `method not supported: ${method}`)
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`)

  // CORS mặc định TẮT (ChatGPT/Claude gọi từ máy chủ, không cần). Bật bằng KATZ_CORS_ORIGINS=https://a.com,https://b.com
  const origin = String(req.headers.origin ?? '')
  const cors = {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    ...(origin && CORS_ORIGINS.includes(origin)
      ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin', 'Access-Control-Allow-Methods': 'POST, GET, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Mcp-Session-Id, MCP-Protocol-Version' }
      : {}),
  }

  if (req.method === 'OPTIONS') {
    res.writeHead(204, cors)
    res.end()
    return
  }

  if (url.pathname === '/health') {
    res.writeHead(200, { ...cors, 'Content-Type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify({ ok: true, name: 'katz', version: PKG_VERSION, profile: activeProfile(), tools: allowedTools().length }))
    return
  }

  // Xác minh tên miền cho OpenAI: OPENAI_APPS_CHALLENGE=<token> (chỉ trả đúng token, văn bản thuần)
  if (url.pathname === '/.well-known/openai-apps-challenge' && process.env.OPENAI_APPS_CHALLENGE) {
    res.writeHead(200, { ...cors, 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' })
    res.end(process.env.OPENAI_APPS_CHALLENGE)
    return
  }

  // Trang chính sách công khai cho form nộp (cùng nội dung với file trong repo)
  const docs = { '/privacy': 'PRIVACY.md', '/terms': 'TERMS.md', '/support': 'SUPPORT.md' }
  if (req.method === 'GET' && docs[url.pathname]) {
    try {
      const body = fs.readFileSync(path.join(ROOT, docs[url.pathname]), 'utf8')
      res.writeHead(200, { ...cors, 'Content-Type': 'text/markdown; charset=utf-8', 'Cache-Control': 'public, max-age=300' })
      res.end(body)
    } catch {
      res.writeHead(404, cors); res.end()
    }
    return
  }

  if (url.pathname === '/mcp' && rateLimited(clientIp(req))) {
    res.writeHead(429, { ...cors, 'Retry-After': '60', 'Content-Type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32000, message: 'rate limit exceeded' } }))
    return
  }

  if (url.pathname !== '/mcp' || req.method !== 'POST') {
    res.writeHead(404, { ...cors, 'Content-Type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify({ ok: false, error: 'use POST /mcp' }))
    return
  }

  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY) {
      res.writeHead(413, cors)
      res.end()
      req.destroy()
      return
    }
    chunks.push(chunk)
  }

  let payload
  try {
    payload = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    res.writeHead(400, { ...cors, 'Content-Type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'parse error' } }))
    return
  }

  try {
    const responses = []
    const messages = Array.isArray(payload) ? payload : [payload]
    for (const message of messages) {
      const response = await handleMessage(message)
      if (response !== null) responses.push(response)
    }
    res.writeHead(200, { ...cors, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
    res.end(JSON.stringify(Array.isArray(payload) ? responses : responses[0] ?? null))
  } catch (err) {
    res.writeHead(500, { ...cors, 'Content-Type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32603, message: String(err?.message ?? err) } }))
  }
})

server.listen(PORT, HOST, () => {
  const shown = HOST === '0.0.0.0' ? 'http://<ip-may-chu>' : `http://${HOST}`
  console.log(`Katz MCP (HTTP) v${PKG_VERSION}`)
  console.log(`  endpoint : ${shown}:${PORT}/mcp`)
  console.log(`  health   : ${shown}:${PORT}/health`)
  console.log(`  profile  : ${activeProfile()}`)
  console.log(`  tools    : ${allowedTools().length} đang bật (đổi bằng: node bin/katz.js panel)`)
  console.log('  host ra ngoài:  HOST=0.0.0.0 PORT=8787 node mcp-http.js  + HTTPS qua nginx/caddy/cloudflared')
})
