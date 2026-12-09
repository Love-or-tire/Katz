import fs from 'node:fs'
import YAML from 'file:///C:/Users/Phuc/.Katz/profiles/desktop/node_modules/yaml/dist/index.js'

const candidates = [
  new URL('../cordis.patch.yml', import.meta.url).pathname.replace(/^[/\\]+/, ''),
  'C:/Users/Phuc/.Katz/profiles/desktop/cordis.patch.yml',
]
for (const file of candidates) {
  let text
  try {
    text = fs.readFileSync(file, 'utf8')
  } catch {
    console.log(`${file} → bỏ qua (không có)`)
    continue
  }
  const doc = YAML.parse(text)
  const rows = doc.filter(e => e.insert).flatMap(e => e.insert)
  const katz = rows.find(r => r.id === 'katz')
  console.log(`${file.split('/').slice(-3).join('/')} → entries ${doc.length} | katz: ${katz ? `rtEnabled=${katz.config?.rtEnabled}` : 'absent'}`)
}