/** Dựng bảng Markdown an toàn (thoát dấu |, xuống dòng; giới hạn kích thước). */
const MAX_ROWS = 200
const MAX_COLS = 20

const cell = v => String(v ?? '').replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim()

export function buildTable({ headers, rows, align } = {}) {
  if (!Array.isArray(rows) || rows.length === 0) return { ok: false, error: 'rows phải là mảng không rỗng (mảng mảng hoặc mảng đối tượng).' }
  if (rows.length > MAX_ROWS) return { ok: false, error: `Tối đa ${MAX_ROWS} dòng.` }
  let cols = Array.isArray(headers) ? headers.map(String) : null
  let data
  if (rows.every(r => Array.isArray(r))) {
    data = rows
  } else if (rows.every(r => r && typeof r === 'object' && !Array.isArray(r))) {
    cols = cols ?? [...new Set(rows.flatMap(r => Object.keys(r)))]
    data = rows.map(r => cols.map(k => r[k]))
  } else {
    return { ok: false, error: 'rows phải đồng nhất: toàn mảng hoặc toàn đối tượng.' }
  }
  const width = cols ? cols.length : Math.max(...data.map(r => r.length))
  if (width === 0 || width > MAX_COLS) return { ok: false, error: `Số cột phải từ 1 đến ${MAX_COLS}.` }
  cols = cols ?? Array.from({ length: width }, (_, i) => `Cột ${i + 1}`)
  const al = Array.from({ length: width }, (_, i) => ({ left: ':---', right: '---:', center: ':---:' })[String(align?.[i] ?? 'left')] ?? ':---')
  const lines = [
    `| ${cols.map(cell).join(' | ')} |`,
    `| ${al.join(' | ')} |`,
    ...data.map(r => `| ${Array.from({ length: width }, (_, i) => cell(r[i])).join(' | ')} |`),
  ]
  return { ok: true, rows: data.length, cols: width, markdown: lines.join('\n') }
}
