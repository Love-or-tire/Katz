/** Lập lịch công việc có phụ thuộc (đường găng). Xác định, không dùng ngày hiện tại ngầm. */
const DAY = 86400000

function parseDate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s ?? ''))
  if (!m) return null
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]))
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] ? d : null
}
const iso = d => d.toISOString().slice(0, 10)
const isWeekend = d => [0, 6].includes(d.getUTCDay())

function addWorkdays(start, days, skipWeekends) {
  let d = new Date(start)
  while (skipWeekends && isWeekend(d)) d = new Date(d.getTime() + DAY)
  let left = Math.max(0, days - 1)
  while (left > 0) {
    d = new Date(d.getTime() + DAY)
    if (!skipWeekends || !isWeekend(d)) left -= 1
  }
  return d
}

export function timeline({ start, tasks, skipWeekends = false, deadline } = {}) {
  const s = parseDate(start)
  if (!s) return { ok: false, error: '`start` phải dạng YYYY-MM-DD hợp lệ.' }
  if (!Array.isArray(tasks) || tasks.length === 0 || tasks.length > 200) return { ok: false, error: '`tasks` là mảng 1–200 phần tử {name, days, dependsOn?}.' }
  const byName = new Map()
  for (const t of tasks) {
    const name = String(t?.name ?? '').trim()
    const days = Number(t?.days)
    if (!name || byName.has(name)) return { ok: false, error: `Tên việc rỗng hoặc trùng: "${name}".` }
    if (!Number.isInteger(days) || days < 1 || days > 3650) return { ok: false, error: `"${name}": days phải là số nguyên 1–3650.` }
    byName.set(name, { name, days, deps: (t.dependsOn ?? []).map(String) })
  }
  for (const t of byName.values()) for (const d of t.deps) if (!byName.has(d)) return { ok: false, error: `"${t.name}" phụ thuộc việc không tồn tại: "${d}".` }
  const done = new Map()
  const state = new Map()
  const visit = name => {
    if (done.has(name)) return done.get(name)
    if (state.get(name) === 1) throw new Error(`Vòng phụ thuộc quanh "${name}".`)
    state.set(name, 1)
    const t = byName.get(name)
    let from = new Date(s)
    for (const dep of t.deps) {
      const e = visit(dep).end
      const next = new Date(e.getTime() + DAY)
      if (next > from) from = next
    }
    const end = addWorkdays(from, t.days, skipWeekends)
    const startReal = skipWeekends ? addWorkdays(from, 1, true) : from
    const r = { name, start: startReal, end, days: t.days, deps: t.deps }
    done.set(name, r)
    state.set(name, 2)
    return r
  }
  try { for (const n of byName.keys()) visit(n) } catch (e) { return { ok: false, error: e.message } }
  const rows = [...done.values()].sort((a, b) => a.start - b.start || a.end - b.end)
  const finish = rows.reduce((m, r) => (r.end > m ? r.end : m), s)
  const critical = new Set()
  const walk = r => { critical.add(r.name); const prev = r.deps.map(d => done.get(d)).find(p => new Date(p.end.getTime() + DAY) >= r.start || (skipWeekends && addWorkdays(new Date(p.end.getTime() + DAY), 1, true) >= r.start)); if (prev) walk(prev) }
  walk(rows.find(r => r.end.getTime() === finish.getTime()))
  const dl = deadline ? parseDate(deadline) : null
  if (deadline && !dl) return { ok: false, error: '`deadline` phải dạng YYYY-MM-DD hợp lệ.' }
  return {
    ok: true, skipWeekends: !!skipWeekends,
    schedule: rows.map(r => ({ name: r.name, start: iso(r.start), end: iso(r.end), days: r.days, dependsOn: r.deps, critical: critical.has(r.name) })),
    finish: iso(finish),
    deadline: dl ? { date: iso(dl), met: finish <= dl, slackDays: Math.round((dl - finish) / DAY) } : null,
    note: 'Không tính ngày lễ. Ngày nghỉ cuối tuần chỉ bỏ qua khi skipWeekends=true.',
  }
}
