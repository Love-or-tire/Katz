/**
 * Sinh khối "DANH MỤC TRI THỨC" trong README từ chính các file knowledge —
 * để README không bao giờ lệch với dữ liệu thật.
 *
 * Chạy: node test/gen-inventory.mjs --write   (mặc định chỉ kiểm, không ghi)
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(here, '..')

const read = rel => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'))

const canvases = read('knowledge/canvases.json')
const toolkits = read('knowledge/toolkits.json')
const competence = read('knowledge/competence.json')
const sources = read('knowledge/official-sources.json')
const tells = read('knowledge/ai-tells.vi.json')

const families = Object.keys(canvases.families)
const professions = canvases.professions
const domains = Object.entries(competence.domains)
const readouts = Object.entries(competence.readouts)
const softwareCount = domains.reduce((n, [, d]) => n + d.software.length, 0)
const formulas = Object.values(toolkits.families).reduce((n, k) => n + k.formulas.length, 0)
const checklist = Object.values(toolkits.families).reduce((n, k) => n + k.checklist.length, 0)
const readoutSteps = readouts.reduce((n, [, r]) => n + r.sequence.length, 0)
const rules = ['openers', 'puffery', 'hedges', 'connectives', 'meta', 'refusals', 'fabrication']
  .reduce((n, k) => n + (tells[k]?.length ?? 0), 0)

const lines = []
lines.push('<!-- INVENTORY:START (sinh tự động bởi node test/gen-inventory.mjs — đừng sửa tay) -->')
lines.push('')
lines.push('## Danh mục tri thức đi kèm')
lines.push('')
lines.push('| Nhóm | Số lượng | Nguồn |')
lines.push('| --- | --- | --- |')
lines.push(`| Khung ngành nghề (canvas) | **${families.length} nhóm · ${professions.length} nghề** | \`knowledge/canvases.json\` |`)
lines.push(`| Bộ công cụ ngành | **${formulas} công thức · ${checklist} mục checklist** | \`knowledge/toolkits.json\` |`)
lines.push(`| Năng lực phần mềm | **${domains.length} lĩnh vực · ${softwareCount} phần mềm** | \`knowledge/competence.json\` |`)
lines.push(`| Quy trình đọc kết quả | **${readouts.length} quy trình · ${readoutSteps} bước** | \`knowledge/competence.json\` |`)
lines.push(`| Kho tài liệu chính thống | **${sources.sources.length} cổng thông tin** | \`knowledge/official-sources.json\` |`)
lines.push(`| Bộ dò văn AI | **${rules} luật** (7 nhóm + bảng thay thế) | \`knowledge/ai-tells.vi.json\` |`)
lines.push('')
lines.push('### Ngành nghề → nhóm khung')
lines.push('')
lines.push('| Nhóm | Nghề |')
lines.push('| --- | --- |')
for (const [id, family] of Object.entries(canvases.families)) {
  const names = professions.filter(job => job.family === id).map(job => job.name)
  lines.push(`| ${family.label} | ${names.join(' · ')} |`)
}
lines.push('')
lines.push('### Phần mềm chuyên ngành (biết đọc gì trên màn hình)')
lines.push('')
lines.push('| Lĩnh vực | Phần mềm | Quy trình đọc |')
lines.push('| --- | --- | --- |')
for (const [id, domain] of domains) {
  const names = domain.software.map(s => s.name.split(' (')[0]).join(' · ')
  lines.push(`| ${domain.label} | ${names} | ${domain.readouts.join(', ')} |`)
}
lines.push('')
lines.push('### Quy trình đọc kết quả')
lines.push('')
lines.push('| id | Đọc gì | Bước | Cờ đỏ |')
lines.push('| --- | --- | --- | --- |')
for (const [id, readout] of readouts) {
  lines.push(`| \`${id}\` | ${readout.label} | ${readout.sequence.length} | ${readout.redFlags.length} |`)
}
lines.push('')
lines.push('### Cổng thông tin chính thống')
lines.push('')
lines.push(sources.sources.map(s => `${s.name}`).join(' · '))
lines.push('')
lines.push('<!-- INVENTORY:END -->')

const block = lines.join('\n')
const readmePath = path.join(root, 'README.md')
const current = fs.readFileSync(readmePath, 'utf8')
const startMarker = '<!-- INVENTORY:START'
const endMarker = '<!-- INVENTORY:END -->'

let next
if (current.includes(startMarker) && current.includes(endMarker)) {
  const start = current.indexOf(startMarker)
  const end = current.indexOf(endMarker) + endMarker.length
  next = `${current.slice(0, start)}${block}${current.slice(end)}`
} else {
  const footer = current.lastIndexOf('\n---\n')
  next = footer === -1
    ? `${current}\n\n${block}\n`
    : `${current.slice(0, footer)}\n${block}\n${current.slice(footer)}`
}
if (process.argv.includes('--write')) {
  fs.writeFileSync(readmePath, next, 'utf8')
} else if (next !== current) {
  console.log('README chưa khớp dữ liệu: chạy `npm run inventory` để cập nhật.')
}

console.log('gen-inventory ok', {
  families: families.length,
  professions: professions.length,
  domains: domains.length,
  software: softwareCount,
  readouts: readouts.length,
  readoutSteps,
  sources: sources.sources.length,
  rules,
  readmeChars: next.length,
})
