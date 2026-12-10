/**
 * Chạy toàn bộ test trong môi trường cô lập: công tắc cấu hình, thư mục dữ liệu và HOME đều là thư mục tạm,
 * để test không bao giờ sửa katz.config.json / README.md đang được theo dõi bởi git.
 */
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'katz-test-'))
const files = [
  'smoke', 'official', 'toolkit', 'host', 'client', 'council', 'competence', 'mcp-install',
  'arbiter', 'orchestrator', 'newtools', 'profile', 'marketplace',
]
const only = process.argv.slice(2)
let failed = 0
for (const name of files) {
  if (only.length && !only.includes(name)) continue
  const file = path.join(root, 'test', `${name}.mjs`)
  if (!fs.existsSync(file)) continue
  const r = spawnSync(process.execPath, [file], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, KATZ_SWITCHES: path.join(tmp, `${name}.switches.json`), KATZ_DATA_DIR: path.join(tmp, `${name}-data`), DSH_HOME: path.join(tmp, `${name}-home`) },
  })
  const ok = r.status === 0
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`)
  if (!ok) { failed += 1; console.log((r.stdout + r.stderr).split('\n').slice(-25).join('\n')) }
}
// gen-inventory ghi README: chạy ở chế độ kiểm (không ghi) khi test
fs.rmSync(tmp, { recursive: true, force: true })
console.log(failed ? `\n${failed} bộ test lỗi` : '\nTất cả test đạt')
process.exit(failed ? 1 : 0)
