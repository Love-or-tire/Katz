#!/usr/bin/env node
/**
 * Dọn gọn dự án Cerberus v3.4.0 thành dạng cây sạch sẽ, bỏ phần npm thừa:
 *  - Gom `apps/` và `google/` vào `integrations/`.
 *  - Gom `fly.toml` vào `deploy/` (giữ `Dockerfile` và `render.yaml` ở root để Render/Docker nhận 1-click).
 *  - Xoá các script cài đặt cũ dư thừa (`install.cmd`, `install.ps1`, `install.sh`, `installer/`, `katz.mcp.json`, `icon-1024.png`).
 *  - Đặt `package.json` ở chế độ `private: true` (không cần publish npm), version `3.4.0`.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.dirname(here)

function moveIfExists(fromRel, toRel) {
  const src = path.join(root, fromRel)
  const dst = path.join(root, toRel)
  if (!fs.existsSync(src)) return
  fs.mkdirSync(path.dirname(dst), { recursive: true })
  if (fs.existsSync(dst)) fs.rmSync(dst, { recursive: true, force: true })
  fs.renameSync(src, dst)
  console.log(`[move]  ${fromRel} -> ${toRel}`)
}

function removeIfExists(rel) {
  const full = path.join(root, rel)
  if (!fs.existsSync(full)) return
  fs.rmSync(full, { recursive: true, force: true })
  console.log(`[clean] Đã xoá: ${rel}`)
}

// 1. Gom nhóm thư mục thành cây gọn
moveIfExists('apps', 'integrations/chatgpt')
moveIfExists('google', 'integrations/google')
moveIfExists('fly.toml', 'deploy/fly.toml')

// 2. Xoá các file cài đặt cũ / thừa
const EXTRA = [
  'install.cmd',
  'install.ps1',
  'install.sh',
  'installer',
  'katz.mcp.json',
  'icon-1024.png',
  'INSTALL.md',
  'INSTALL-DESKTOP.md',
  'katz_all.txt',
  'scripts/finalize-cerberus.mjs',
]
for (const rel of EXTRA) removeIfExists(rel)

// 3. Làm gọn package.json (bỏ publish npm)
const pkgPath = path.join(root, 'package.json')
if (fs.existsSync(pkgPath)) {
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'))
  pkg.name = 'cerberus'
  pkg.mcpName = 'io.github.Love-or-tire/cerberus'
  pkg.version = '3.4.0'
  pkg.private = true
  delete pkg.files
  delete pkg.scripts?.prepublishOnly
  pkg.scripts = pkg.scripts ?? {}
  pkg.scripts['publish:registry'] = 'npx -y mcp-publisher publish'
  fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8')
  console.log('[clean] package.json (private: true, v3.4.0, bỏ cấu hình npm publish)')
}

console.log('\nHoàn tất dọn cây thư mục Cerberus v3.4.0! Chạy: npm test')
