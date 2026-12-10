/**
 * Đóng gói Cerberus thành plugin Claude có một thư mục gốc `cerberus/`.
 * Chạy: node scripts/build-cerberus-plugin.mjs
 * Kết quả: dist/cerberus-plugin/cerberus/ và dist/cerberus-plugin.zip
 */
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(here, '..')
const dist = path.join(root, 'dist')
const src = path.join(dist, 'katz-plugin')
const outRoot = path.join(dist, 'cerberus-plugin')
const out = path.join(outRoot, 'cerberus')

execFileSync(process.execPath, [path.join(here, 'build-claude-plugin.mjs')], { stdio: 'inherit', cwd: root })

fs.rmSync(outRoot, { recursive: true, force: true })
fs.cpSync(src, out, { recursive: true })

const manifestFile = path.join(out, '.claude-plugin', 'plugin.json')
const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'))
manifest.name = 'cerberus'
manifest.displayName = 'Cerberus'
fs.writeFileSync(manifestFile, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8')

fs.renameSync(path.join(out, 'skills', 'katz'), path.join(out, 'skills', 'cerberus'))
const skillFile = path.join(out, 'skills', 'cerberus', 'SKILL.md')
fs.writeFileSync(skillFile, fs.readFileSync(skillFile, 'utf8').replace(/^name: katz$/m, 'name: cerberus'), 'utf8')

// Zip có đúng một thư mục gốc `cerberus/`, đường dẫn dùng dấu /.
const zipPath = path.join(dist, 'cerberus-plugin.zip')
fs.rmSync(zipPath, { force: true })
const py = [
  'import zipfile, os, sys',
  "z = zipfile.ZipFile(sys.argv[1], 'w', zipfile.ZIP_DEFLATED)",
  "for r, _, files in os.walk('cerberus'):",
  '    for n in files:',
  "        z.write(os.path.join(r, n).replace(os.sep, '/'))",
  'z.close()',
].join('\n')
execFileSync('python', ['-c', py, zipPath], { cwd: outRoot, stdio: 'inherit' })
console.log(`cerberus plugin: ${zipPath}`)
