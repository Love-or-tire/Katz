import fs from 'node:fs'
import YAML from 'file:///C:/Users/Phuc/.dsh/profiles/desktop/node_modules/yaml/dist/index.js'

for (const file of [
  new URL('../cordis.patch.yml', import.meta.url).pathname.replace(/^\/+/,''),
  'C:/Users/Phuc/Downloads/dsh-katz/cordis.patch.yml',
  'C:/Users/Phuc/.dsh/profiles/desktop/cordis.patch.yml',
]) {
  const doc = YAML.parse(fs.readFileSync(file, 'utf8'))
  const rows = doc.filter(e => e.insert).flatMap(e => e.insert)
  const sauce = rows.find(r => r.id === 'katz')
  console.log(file.split('/').slice(-3).join('/'), '→ entries', doc.length, '| katz:', sauce ? `rtEnabled=${sauce.config?.rtEnabled}` : 'absent')
}
