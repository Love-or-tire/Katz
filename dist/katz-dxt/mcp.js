#!/usr/bin/env node
/**
 * MCP server (stdio, JSON-RPC 2.0) — cầu nối để mọi AI desktop dùng Katz.
 * Lõi tool nằm ở lib/mcp-core.js (dùng chung với bản HTTP cho marketplace).
 */
import readline from 'node:readline'
import { TOOLS, PKG_VERSION, config, lib } from './lib/mcp-core.js'
import { enabledTools, load as loadCaps } from './lib/capabilities.js'
const VERSION = PKG_VERSION

function send(message) {
  process.stdout.write(`${JSON.stringify(message)}\n`)
}
function text(value) {
  return [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value, null, 2) }]
}

async function handle(request) {
  const { id, method, params } = request
  const reply = result => send({ jsonrpc: '2.0', id, result })
  const fail = (code, message) => send({ jsonrpc: '2.0', id, error: { code, message } })

  if (method === 'initialize') {
    reply({
      protocolVersion: params?.protocolVersion ?? '2024-11-05',
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: 'katz', version: VERSION },
      instructions: `Katz v${VERSION}: bộ luật + công cụ đa ngành. Gọi katz_apply trước khi làm việc chuyên môn, katz_read trước khi kết luận từ tài liệu, katz_audit/katz_claims trước khi xuất bản viết.`,
    })
    return
  }
  if (method === 'notifications/initialized' || method === 'initialized') return
  if (method === 'ping') {
    reply({})
    return
  }
  if (method === 'tools/list') {
    const allowed = new Set(enabledTools(loadCaps()))
    reply({ tools: TOOLS.filter(tool => allowed.has(tool.name)).map(tool => ({ name: tool.name, description: tool.description, inputSchema: tool.inputSchema })) })
    return
  }
  if (method === 'tools/call') {
    const name = params?.name
    const allowed = new Set(enabledTools(loadCaps()))
    const tool = TOOLS.find(entry => entry.name === name)
    if (tool !== undefined && !allowed.has(tool.name)) {
      reply({ content: text({ error: 'group-disabled', tool: name, hint: 'Bật nhóm này trong bảng điều khiển: katz panel' }), isError: true })
      return
    }
    if (tool === undefined) {
      fail(-32602, `unknown tool: ${name}`)
      return
    }
    try {
      const cfg = await config()
      const value = await tool.run(params?.arguments ?? {}, cfg)
      reply({ content: text(value), isError: false })
    } catch (error) {
      reply({ content: text({ error: String(error?.message ?? error) }), isError: true })
    }
    return
  }
  if (method === 'resources/list') {
    reply({ resources: [] })
    return
  }
  if (method === 'prompts/list') {
    reply({ prompts: [] })
    return
  }
  fail(-32601, `method not supported: ${method}`)
}

const rl = readline.createInterface({ input: process.stdin })
rl.on('line', line => {
  const trimmed = line.trim()
  if (trimmed.length === 0) return
  let request
  try {
    request = JSON.parse(trimmed)
  } catch {
    send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'parse error' } })
    return
  }
  if (request.id === undefined) {
    // notification: xử lý không trả lời
    void handle(request)
    return
  }
  handle(request).catch(error => {
    send({ jsonrpc: '2.0', id: request.id, error: { code: -32603, message: String(error?.message ?? error) } })
  })
})
rl.on('close', () => process.exit(0))

process.on('uncaughtException', error => {
  process.stderr.write(`katz mcp fatal: ${String(error?.stack ?? error)}\n`)
  process.exit(1)
})