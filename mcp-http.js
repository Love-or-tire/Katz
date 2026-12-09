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
import { TOOLS, PKG_VERSION, config, lib } from './lib/mcp-core.js'
import { enabledTools, load as loadCaps } from './lib/capabilities.js'

const PORT = Number(process.env.PORT ?? 8787)
const HOST = process.env.HOST ?? '127.0.0.1'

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
      return result({ tools: allowedTools().map(tool => ({ name: tool.name, description: tool.description, inputSchema: tool.inputSchema })) })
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
        return result({ content: textContent(value), isError: false })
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

  const cors = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, Mcp-Session-Id, MCP-Protocol-Version',
    'Access-Control-Expose-Headers': 'Mcp-Session-Id',
  }

  if (req.method === 'OPTIONS') {
    res.writeHead(204, cors)
    res.end()
    return
  }

  if (url.pathname === '/health') {
    res.writeHead(200, { ...cors, 'Content-Type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify({ ok: true, name: 'katz', version: PKG_VERSION, tools: allowedTools().length }))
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
    if (size > 4 * 1024 * 1024) {
      res.writeHead(413, cors)
      res.end()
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
  console.log(`  tools    : ${allowedTools().length} đang bật (đổi bằng: node bin/katz.js panel)`)
  console.log('  host ra ngoài:  HOST=0.0.0.0 PORT=8787 node mcp-http.js  + HTTPS qua nginx/caddy/cloudflared')
})
