/** Checklist nghiệm thu: dựng từ tiêu chí và theo dõi tiến độ. */
const norm = s => String(s ?? '').trim().replace(/\s+/g, ' ')

export function checklist({ action = 'build', items, done } = {}) {
  const list = (Array.isArray(items) ? items : String(items ?? '').split(/\r?\n/)).map(norm).map(s => s.replace(/^([-*•]|\d+[.)]|\[[ xX]\])\s*/, '')).filter(Boolean)
  if (list.length === 0) return { ok: false, error: '`items` rỗng (mảng chuỗi hoặc văn bản mỗi dòng một tiêu chí).' }
  if (list.length > 300) return { ok: false, error: 'Tối đa 300 tiêu chí.' }
  const seen = new Set()
  const entries = []
  const dupes = []
  for (const text of list) {
    const k = text.toLowerCase()
    if (seen.has(k)) { dupes.push(text); continue }
    seen.add(k)
    entries.push({ id: `C-${String(entries.length + 1).padStart(2, '0')}`, text })
  }
  if (action === 'build') {
    return { ok: true, count: entries.length, duplicatesRemoved: dupes, markdown: entries.map(e => `- [ ] **${e.id}** ${e.text}`).join('\n'), items: entries }
  }
  if (action === 'check') {
    const doneSet = new Set((Array.isArray(done) ? done : []).map(d => String(d).trim().toUpperCase()))
    const unknown = [...doneSet].filter(d => !entries.some(e => e.id === d))
    const rows = entries.map(e => ({ ...e, done: doneSet.has(e.id) }))
    const n = rows.filter(r => r.done).length
    return { ok: true, count: entries.length, done: n, remaining: entries.length - n, percent: Math.round((n / entries.length) * 100), unknownIds: unknown, pending: rows.filter(r => !r.done), markdown: rows.map(r => `- [${r.done ? 'x' : ' '}] **${r.id}** ${r.text}`).join('\n') }
  }
  return { ok: false, error: '`action` phải là build | check.' }
}
