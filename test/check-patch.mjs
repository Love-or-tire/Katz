import fs from 'node:fs'
import YAML from 'file:///C:/Users/Phuc/.Katz/profiles/desktop/node_modules/yaml/dist/index.js'

const doc = YAML.parse(fs.readFileSync('C:/Users/Phuc/.Katz/profiles/desktop/cordis.patch.yml', 'utf8'))
const rows = doc.filter(e => e.insert).flatMap(e => e.insert)
console.log('entries:', doc.length)
console.log('insert rows:', JSON.stringify(rows.map(r => r.id ?? r.name)))
const sauce = rows.find(r => r.id === 'katz')
console.log('katz row:', JSON.stringify(sauce))
if (!sauce) throw new Error('thiếu dòng katz trong patch')
