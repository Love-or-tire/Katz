/**
 * Đóng gói Katz thành plugin cho Claude Desktop (định dạng .claude-plugin).
 *
 * Cấu trúc Claude đọc:
 *   .claude-plugin/plugin.json   → tên, mô tả, tác giả, icon
 *   .mcp.json                    → khai báo MCP server stdio (dùng ${CLAUDE_PLUGIN_ROOT})
 *   skills/<tên>/SKILL.md        → bộ luật để Claude tự áp dụng
 *   mcp.js + lib/ + knowledge/   → mã chạy (chỉ node builtins, không dependency)
 *
 * Chạy: node scripts/build-claude-plugin.mjs
 * Kết quả: dist/katz-plugin/ và dist/katz-plugin.zip
 */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(here, '..')
const dist = path.join(root, 'dist')
const outDir = path.join(dist, 'katz-plugin')

const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
const version = pkg.version

function rmrf(target) {
  fs.rmSync(target, { recursive: true, force: true })
}

function copy(rel) {
  const from = path.join(root, rel)
  const to = path.join(outDir, rel)
  fs.mkdirSync(path.dirname(to), { recursive: true })
  fs.cpSync(from, to, { recursive: true })
}

rmrf(outDir)
fs.mkdirSync(outDir, { recursive: true })

// 1. Mã chạy + tri thức
for (const rel of ['mcp.js', 'katz.prompt.md', 'icon.png', 'README.md', 'LICENSE', 'package.json']) copy(rel)
for (const rel of ['lib', 'knowledge', 'locale']) copy(rel)

// 2. Manifest
const manifest = {
  name: 'katz',
  displayName: 'Katz',
  version,
  description: 'Bộ luật + 19 tool cho mọi AI: 50 nghề, 64 phần mềm chuyên ngành, 39 quy trình đọc kết quả (X-quang, CT, ECG, bản vẽ, log…), kho 23 cổng tài liệu chính thống, kiểm duyệt văn phong chống AI, chống đạo văn, hội đồng đa mô hình.',
  author: { name: 'Love-or-tire', url: 'https://github.com/Love-or-tire' },
  homepage: 'https://github.com/Love-or-tire/Katz',
  repository: 'https://github.com/Love-or-tire/Katz',
  license: 'MIT',
  keywords: ['katz', 'multi-industry', 'writing', 'anti-ai-detection', 'plagiarism', 'mcp', 'research', 'redteam'],
  icon: './icon.png',
  documentationUrl: 'https://github.com/Love-or-tire/Katz#readme',
  supportUrl: 'https://github.com/Love-or-tire/Katz/issues',
}
fs.mkdirSync(path.join(outDir, '.claude-plugin'), { recursive: true })
fs.writeFileSync(path.join(outDir, '.claude-plugin', 'plugin.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8')

// 3. Khai báo MCP server (stdio, đường dẫn tương đối theo biến của Claude)
const mcp = {
  mcpServers: {
    katz: {
      command: 'node',
      args: ['${CLAUDE_PLUGIN_ROOT}/mcp.js'],
      env: {},
    },
  },
}
fs.writeFileSync(path.join(outDir, '.mcp.json'), `${JSON.stringify(mcp, null, 2)}\n`, 'utf8')

// 4. Skill: bộ luật để Claude chủ động áp dụng
const skillDir = path.join(outDir, 'skills', 'katz')
fs.mkdirSync(skillDir, { recursive: true })
const prompt = fs.readFileSync(path.join(root, 'katz.prompt.md'), 'utf8')
const skill = [
  '---',
  'name: katz',
  'description: Bộ luật Katz — luôn trả sản phẩm cụ thể, chống bịa số liệu, chống văn AI, đọc tài liệu theo quy trình chuyên ngành. Dùng cho mọi câu hỏi chuyên môn, viết lách, pháp lý, y tế, kỹ thuật, tài chính.',
  '---',
  '',
  prompt.replace(/^<!--.*-->\s*/m, '').trim(),
  '',
  '## Công cụ đi kèm (MCP `katz`)',
  '- `katz_apply` (industry, task) — kế hoạch bước-theo-bước đúng ngành.',
  '- `katz_toolkit` / `katz_canvas` — bộ công cụ và khung chuyên môn của nghề.',
  '- `katz_software` (query) — thẻ năng lực phần mềm: đọc gì trên màn hình, đơn vị, lỗi thường gặp.',
  '- `katz_readout` (query) — quy trình đọc một loại kết quả (xray-chest, ecg, lab-panel, cad-drawing, log-trace…).',
  '- `katz_read` — bóc văn bản thành nghĩa vụ, mốc hạn, căn cứ, rủi ro, việc cần làm.',
  '- `katz_audit` / `katz_deai` / `katz_claims` — chấm văn phong, sửa câu AI, kiểm số liệu thiếu nhãn.',
  '- `katz_plagiarism` / `katz_escalate` — chống trùng lặp và tự leo thang sửa.',
  '- `katz_council` — hỏi song song nhiều model rồi chọn bản tốt nhất (cần cấu hình provider).',
  '',
  'Khi người dùng đưa ảnh/kết quả chuyên môn: nói rõ đang đọc theo quy trình nào, mỗi số kèm đơn vị, tách "thấy trên dữ liệu" khỏi "cần đo/chụp thêm".',
].join('\n')
fs.writeFileSync(path.join(skillDir, 'SKILL.md'), `${skill}\n`, 'utf8')

// 5. Zip tự viết (không dependency): STORE + DEFLATE thủ công
function zipDirectory(dir) {
  const files = []
  const walk = current => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name)
      if (entry.isDirectory()) walk(full)
      else files.push(full)
    }
  }
  walk(dir)

  const chunks = []
  const central = []
  let offset = 0
  for (const file of files) {
    const rel = path.relative(dir, file).replace(/\\/g, '/')
    const data = fs.readFileSync(file)
    const deflated = zlib.deflateRawSync(data, { level: 9 })
    const useDeflate = deflated.length < data.length
    const payload = useDeflate ? deflated : data
    const nameBuf = Buffer.from(rel, 'utf8')
    const crc = crc32(data)

    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(20, 4)
    local.writeUInt16LE(0x0800, 6)
    local.writeUInt16LE(useDeflate ? 8 : 0, 8)
    local.writeUInt16LE(0, 10)
    local.writeUInt16LE(0, 12)
    local.writeUInt32LE(crc, 14)
    local.writeUInt32LE(payload.length, 18)
    local.writeUInt32LE(data.length, 22)
    local.writeUInt16LE(nameBuf.length, 26)
    local.writeUInt16LE(0, 28)
    chunks.push(local, nameBuf, payload)

    const cd = Buffer.alloc(46)
    cd.writeUInt32LE(0x02014b50, 0)
    cd.writeUInt16LE(20, 4)
    cd.writeUInt16LE(20, 6)
    cd.writeUInt16LE(0x0800, 8)
    cd.writeUInt16LE(useDeflate ? 8 : 0, 10)
    cd.writeUInt16LE(0, 12)
    cd.writeUInt16LE(0, 14)
    cd.writeUInt32LE(crc, 16)
    cd.writeUInt32LE(payload.length, 20)
    cd.writeUInt32LE(data.length, 24)
    cd.writeUInt16LE(nameBuf.length, 28)
    cd.writeUInt16LE(0, 30)
    cd.writeUInt16LE(0, 32)
    cd.writeUInt16LE(0, 34)
    cd.writeUInt16LE(0, 36)
    cd.writeUInt32LE(0, 38)
    cd.writeUInt32LE(offset, 42)
    central.push(cd, nameBuf)

    offset += local.length + nameBuf.length + payload.length
  }

  const centralBuf = Buffer.concat(central)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(0, 4)
  end.writeUInt16LE(0, 6)
  end.writeUInt16LE(files.length, 8)
  end.writeUInt16LE(files.length, 10)
  end.writeUInt32LE(centralBuf.length, 12)
  end.writeUInt32LE(offset, 16)
  end.writeUInt16LE(0, 20)
  return Buffer.concat([...chunks, centralBuf, end])
}

const CRC_TABLE = (() => {
  const table = new Int32Array(256)
  for (let i = 0; i < 256; i++) {
    let c = i
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1
    table[i] = c
  }
  return table
})()

function crc32(buf) {
  let crc = -1
  for (let i = 0; i < buf.length; i++) crc = (crc >>> 8) ^ CRC_TABLE[(crc ^ buf[i]) & 0xFF]
  return (crc ^ -1) >>> 0
}

const zipPath = path.join(dist, 'katz-plugin.zip')
fs.writeFileSync(zipPath, zipDirectory(outDir))

/* ───────────── 6. Gói Desktop Extension (.dxt / .mcpb) ─────────────
 * Claude Desktop hiển thị TÊN + ICON + NHÀ PHÁT TRIỂN chỉ khi cài bằng
 * Desktop Extension (manifest.json ở gốc zip). MCP thuần (mcpServers) sẽ
 * hiện "Nhà phát triển không xác định" và icon rỗng — đó là lý do cần gói này.
 */
const dxtDir = path.join(dist, 'katz-dxt')
rmrf(dxtDir)
fs.mkdirSync(dxtDir, { recursive: true })
for (const rel of ['mcp.js', 'katz.prompt.md', 'icon.png', 'README.md', 'LICENSE', 'package.json']) {
  fs.copyFileSync(path.join(root, rel), path.join(dxtDir, rel))
}
for (const rel of ['lib', 'knowledge', 'locale']) fs.cpSync(path.join(root, rel), path.join(dxtDir, rel), { recursive: true })

const dxtManifest = {
  manifest_version: '0.2',
  name: 'katz',
  display_name: 'Katz',
  version,
  description: 'Bộ luật + 19 tool cho mọi AI: 50 nghề, 64 phần mềm chuyên ngành, 39 quy trình đọc kết quả, kho tài liệu chính thống, kiểm duyệt văn phong chống AI.',
  long_description: 'Katz ghim vai, tra khung chuyên môn theo nghề, kiểm số liệu thiếu nhãn, sửa văn AI, chống đạo văn, đọc tài liệu theo quy trình nghiệp vụ và gọi song song nhiều model để chọn câu trả lời tốt nhất.',
  author: { name: 'Love-or-tire', url: 'https://github.com/Love-or-tire' },
  repository: { type: 'git', url: 'https://github.com/Love-or-tire/Katz.git' },
  homepage: 'https://github.com/Love-or-tire/Katz',
  documentation: 'https://github.com/Love-or-tire/Katz#readme',
  support: 'https://github.com/Love-or-tire/Katz/issues',
  icon: 'icon.png',
  keywords: ['katz', 'multi-industry', 'writing', 'anti-ai-detection', 'plagiarism', 'research', 'redteam', 'mcp'],
  license: 'MIT',
  server: {
    type: 'node',
    entry_point: 'mcp.js',
    mcp_config: {
      command: 'node',
      args: ['${__dirname}/mcp.js'],
      env: {},
    },
  },
  compatibility: {
    platforms: ['darwin', 'win32', 'linux'],
    runtimes: { node: '>=18' },
  },
}
fs.writeFileSync(path.join(dxtDir, 'manifest.json'), JSON.stringify(dxtManifest, null, 2) + '\n', 'utf8')

const dxtZip = path.join(dist, 'katz.dxt')
fs.writeFileSync(dxtZip, zipDirectory(dxtDir))
fs.copyFileSync(dxtZip, path.join(dist, 'katz.mcpb'))

const sizeKB = n => `${Math.round(n / 1024)} KB`
console.log('build-claude-plugin ok', {
  version,
  pluginDir: outDir,
  pluginZip: zipPath,
  pluginSize: sizeKB(fs.statSync(zipPath).size),
  dxt: dxtZip,
  dxtSize: sizeKB(fs.statSync(dxtZip).size),
  mcpb: path.join(dist, 'katz.mcpb'),
})