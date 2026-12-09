/**
 * Kiểm kho tài liệu chính thống bằng HTTP server cục bộ (không ra Internet):
 * lấy về → lưu đĩa → digest cho prompt → tìm → thêm tài liệu nội bộ → nhịp làm mới.
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'

const home = fs.mkdtempSync(path.join(os.tmpdir(), 'katz-src-'))
process.env.DSH_HOME = home

const { loadConfig } = await import('../lib/config.js')
const official = await import('../lib/official.js')

const HTML_A = `<!doctype html><html><head><title>Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân</title>
<style>body{color:#000}</style></head><body><nav>Menu</nav>
<main><h1>Nghị định 13/2023/NĐ-CP</h1>
<p>Hiệu lực từ 01/07/2023. Dữ liệu cá nhân nhạy cảm phải có sự đồng ý riêng.</p>
<p>Thời hạn xử lý hồ sơ tối đa 72 giờ.</p></main><script>var x=1</script></body></html>`

const server = http.createServer((req, res) => {
  if (req.url === '/a') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    res.end(HTML_A)
    return
  }
  res.writeHead(503, { 'Content-Type': 'text/plain' })
  res.end('maintenance')
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const port = server.address().port

const catalog = [
  { id: 'fake-nghi-dinh', name: 'Nguồn thử A (luật)', url: `http://127.0.0.1:${port}/a`, kind: 'legal', cadenceHours: 24, trust: 'thử' },
  { id: 'fake-hong', name: 'Nguồn thử B (hỏng)', url: `http://127.0.0.1:${port}/b`, kind: 'policy', cadenceHours: 24, trust: 'thử' },
]

const cfg = loadConfig({ memoryDir: path.join(home, 'AI') })

// 1. Lấy về: 1 ok, 1 lỗi; file cache + index được ghi.
const first = await official.refresh(cfg, { force: true, catalogOverride: catalog })
assert.equal(first.refreshed, 2)
assert.equal(first.ok, 1)
assert.equal(first.failed, 1)
const okRow = first.results.find(r => r.id === 'fake-nghi-dinh')
assert.equal(okRow.status, 'ok')
assert.ok(okRow.chars > 90)
const failRow = first.results.find(r => r.id === 'fake-hong')
assert.equal(failRow.status, 'http-503')

const dir = official.officialDir(cfg)
assert.equal(fs.existsSync(path.join(dir, 'fake-nghi-dinh.txt')), true)
const body = fs.readFileSync(path.join(dir, 'fake-nghi-dinh.txt'), 'utf8')
assert.ok(body.includes('72 giờ'))
assert.ok(!body.includes('<script>'), 'phải bóc script')
assert.ok(!body.includes('<title>'), 'phải bóc thẻ')

// 2. Index có sha256 + thời điểm.
const index = official.loadIndex(cfg)
assert.equal(index['fake-nghi-dinh'].sha256.length, 64)
assert.ok(Date.parse(index['fake-nghi-dinh'].fetchedAt) > 0)

// 3. Nhịp: gọi lại không force thì bỏ qua cả hai.
const second = await official.refresh(cfg, { catalogOverride: catalog })
assert.equal(second.refreshed, 0)
assert.equal(second.skipped, 2)

// 4. Digest cho prompt: có tên nguồn, ngày, trích đoạn; nguồn lỗi không xuất hiện.
const digest = official.digest(cfg, 10)
assert.ok(digest.includes('Nguồn thử A'))
assert.ok(!digest.includes('Nguồn thử B'))

// 5. Tìm trong bản đã lấy.
const found = official.search(cfg, 'dữ liệu cá nhân', 5)
assert.equal(found.hits.length, 1)
assert.equal(found.hits[0].id, 'fake-nghi-dinh')
assert.ok(found.hits[0].snippet.length > 20)
assert.equal(found.hits[0].sha256.length, 64)

// 6. Tài liệu nội bộ (văn bản xác nhận của trường).
const doc = official.addLocal(cfg, {
  name: 'Xac nhan cua truong 2025',
  text: 'Trường Đại học X xác nhận sinh viên Nguyễn Văn A đã hoàn thành 132 tín chỉ, điểm trung bình 3.42/4.0, xếp loại Giỏi.',
})
assert.ok(doc.id.startsWith('school:'))
const stats = official.stats(cfg)
assert.equal(stats.local, 1)
assert.equal(stats.cached, 1)
assert.equal(stats.failed, 1)
const schoolHit = official.search(cfg, 'tín chỉ', 5)
assert.ok(schoolHit.hits.some(h => h.kind === 'school'))
assert.ok(official.digest(cfg, 10).includes('school'), 'tài liệu trường phải vào prompt digest')

// 7. Index lại không nhân bản.
const again = official.indexSchool(cfg)
assert.equal(again.added, 0)

// 8. Catalog thật có đủ nguồn pháp lý chủ chốt.
const real = official.catalog().sources
assert.ok(real.length >= 20)
for (const id of ['vbpl', 'congbao', 'moet', 'gso', 'tcvn', 'dav']) {
  assert.ok(real.some(s => s.id === id), `thiếu nguồn ${id}`)
}
assert.ok(real.every(s => s.kind && s.trust))

server.close()
console.log('official ok', { cached: stats.cached, local: stats.local, failed: stats.failed, digestLines: digest.split('\n').length })
