/**
 * Kiểm hội đồng đa mô hình bằng server OpenAI-compatible giả (không ra Internet):
 * 3 provider chất lượng khác nhau → phải chọn bản tốt nhất, phản biện chéo, hoàn thiện, kiểm lại.
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'

const home = fs.mkdtempSync(path.join(os.tmpdir(), 'katz-council-'))
process.env.DSH_HOME = home

const { loadConfig } = await import('../lib/config.js')
const { council, scoreAnswer } = await import('../lib/council.js')
const { ping, describe, maskKey } = await import('../lib/providers.js')

const GOOD = [
  'Bảng cấu hình đề xuất cho 8 vCPU [GIẢ ĐỊNH biên ±10%]:',
  '',
  '| tham số | giá trị | căn cứ |',
  '| --- | --- | --- |',
  '| `THREADS` | 16 | [ĐO] thử trên lab 8 vCPU, p95 180 ms |',
  '| `RATE` | 50 req/s | [GIẢ ĐỊNH] nới tới khi lỗi 429 |',
  '',
  '1. Chạy `nmap -sV -p 443 TARGET` để xác nhận dịch vụ trước khi nới rate.',
  '2. Ghi log vào `RESULT_DIR` rồi so p95 giữa hai mức thread.',
  'Sau khi có p95, nới `RATE` thêm 25% nếu tỉ lệ lỗi dưới 1%.',
].join('\n')

const MEH = 'Nhìn chung, đây là giải pháp toàn diện. Theo nghiên cứu, 68% hệ thống gặp vấn đề hiệu năng. Bạn nên tăng thread và giảm rate.'

const BAD = 'Trong thế giới hiện nay, tối ưu hiệu năng đóng vai trò vô cùng quan trọng. Tôi không thể đưa ra cấu hình cụ thể. Hy vọng bài viết này giúp bạn.'

const REFINED = `${GOOD}\n\n[GIẢ ĐỊNH] Nếu p95 vượt 250 ms ở mức 16 thread thì quay lại 8 thread và giữ \`RATE\` 50 req/s.`

function answerFor(model) {
  if (model === 'good-model') return GOOD
  if (model === 'meh-model') return MEH
  return BAD
}

let calls = { total: 0, critique: 0, refine: 0 }

const server = http.createServer(async (req, res) => {
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
  calls.total += 1
  const messages = body.messages ?? []
  const system = messages.filter(m => m.role === 'system').map(m => m.content).join('\n')
  const last = messages[messages.length - 1]?.content ?? ''

  if (last === 'ping') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ choices: [{ message: { content: 'pong' } }], usage: { total_tokens: 2 } }))
    return
  }
  if (system.includes('Chấm điểm câu trả lời')) {
    calls.critique += 1
    const score = last.includes('| `THREADS` |') ? '9/10 — có bảng, số liệu có nhãn' : '4/10 — sáo rỗng, thiếu sản phẩm'
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ choices: [{ message: { content: score } }] }))
    return
  }
  if (last.includes('Hoàn thiện bản trên')) {
    calls.refine += 1
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ choices: [{ message: { content: REFINED } }] }))
    return
  }
  res.writeHead(200, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify({
    choices: [{ message: { content: answerFor(body.model) }, finish_reason: 'stop' }],
    usage: { prompt_tokens: 100, completion_tokens: 200 },
  }))
})

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const base = `http://127.0.0.1:${server.address().port}`

const providers = [
  { name: 'good', baseUrl: base, model: 'good-model', apiKey: 'sk-good-1234567890' },
  { name: 'meh', baseUrl: base, model: 'meh-model', apiKey: 'sk-meh-1234567890' },
  { name: 'bad', baseUrl: base, model: 'bad-model', apiKey: 'sk-bad-1234567890' },
]
const cfg = loadConfig({ memoryDir: path.join(home, 'AI'), providers, councilEnabled: true })

// 1. Che khoá + mô tả provider.
assert.equal(maskKey('sk-good-1234567890'), 'sk-***90')
const described = describe(providers)
assert.equal(described.length, 3)
assert.ok(described.every(p => p.ready && p.key.includes('***')))

// 2. Ping.
const pings = await Promise.all(providers.map(p => ping(p)))
assert.ok(pings.every(r => r.ok))

// 3. Chấm cục bộ phân biệt được ba bản.
const goodScore = scoreAnswer(GOOD, cfg)
const badScore = scoreAnswer(BAD, cfg)
const mehScore = scoreAnswer(MEH, cfg)
assert.ok(goodScore.parts.human > badScore.parts.human)
assert.equal(goodScore.parts.product, 100)
assert.equal(badScore.parts.product, 0)
assert.equal(mehScore.claimsVerdict, 'fabricated-risk')
assert.ok(goodScore.parts.factual > mehScore.parts.factual)
// Bản "hoàn thiện" thêm số liệu không nhãn phải bị chấm thấp hơn — cơ chế chống hồi quy dựa vào đây.
const unlabeledRefine = scoreAnswer(`${GOOD}\n\nNếu p95 vượt 250 ms ở mức 16 thread thì quay lại 8 thread.`, cfg)
assert.ok(unlabeledRefine.base < goodScore.base, 'số liệu không nhãn phải bị trừ điểm')

// 4. Hội đồng: chọn bản 'good', có phản biện chéo + hoàn thiện, kiểm lại sạch.
const before = { ...calls }
const result = await council(cfg, { question: 'Cấu hình thread/rate cho scanner trên 8 vCPU?', system: 'Bạn là Katz.' })
assert.equal(result.ok, true)
assert.equal(result.candidates.length, 3)
assert.equal(result.best.provider, 'good', `phải chọn provider tốt nhất, nhận ${result.best.provider}`)
assert.ok(result.best.score > 60, `điểm bản tốt phải cao, nhận ${result.best.score}`)
assert.ok(result.best.text.includes('`THREADS`'))
assert.equal(calls.critique - before.critique, 3, 'phải phản biện chéo 3 bản mạnh nhất')
assert.equal(calls.refine - before.refine, 1, 'phải hoàn thiện đúng một lần')
assert.equal(result.refine.applied, true)
assert.ok(result.verification.hasProduct)
assert.equal(result.verification.claims !== 'fabricated-risk', true)

// 5. Không có provider đủ → trả lỗi cấu hình, không ném.
const empty = await council(loadConfig({ memoryDir: path.join(home, 'AI'), providers: [] }), { question: 'x' })
assert.equal(empty.ok, false)
assert.equal(empty.error, 'no-provider')
assert.ok(empty.hint.includes('Settings'))

// 6. Provider chết (sai cổng) không làm hỏng cả hội đồng.
const mixed = loadConfig({
  memoryDir: path.join(home, 'AI'),
  providers: [...providers, { name: 'dead', baseUrl: 'http://127.0.0.1:1', model: 'x', apiKey: 'k' }],
})
const partial = await council(mixed, { question: 'Cấu hình thread?', criticize: false, refine: false })
assert.equal(partial.ok, true)
assert.equal(partial.usage.failed, 1)
assert.equal(partial.best.provider, 'good')

server.close()
console.log('council ok', {
  best: result.best.provider,
  score: result.best.score,
  critiqueCalls: calls.critique,
  refineApplied: result.refine.applied,
  failedProviderHandled: partial.usage.failed,
})
