/** Trích thuật ngữ ứng viên + kiểm tính nhất quán cách viết. Xác định, không gọi model. */
const MAX_CHARS = 200000

export function glossary(text, { max = 40 } = {}) {
  const body = String(text ?? '')
  if (!body.trim()) return { ok: false, error: 'Cần `text`.' }
  if (body.length > MAX_CHARS) return { ok: false, error: `Văn bản tối đa ${MAX_CHARS} ký tự.` }
  const found = new Map()
  const add = (term, kind, index) => {
    const key = term.toLowerCase()
    const e = found.get(key) ?? { term, kind, count: 0, firstAt: index, forms: new Set() }
    e.count += 1
    e.forms.add(term)
    found.set(key, e)
  }
  for (const m of body.matchAll(/\b[A-ZĐ][A-Z0-9Đ]{1,7}\b/gu)) add(m[0], 'viết tắt', m.index)
  for (const m of body.matchAll(/["“]([^"”\n]{3,60})["”]/gu)) add(m[1].trim(), 'trong ngoặc kép', m.index)
  for (const m of body.matchAll(/\b(?:\p{Lu}[\p{L}0-9]+)(?:\s+\p{Lu}[\p{L}0-9]+){1,3}\b/gu)) add(m[0], 'tên / cụm viết hoa', m.index)
  const defs = []
  for (const m of body.matchAll(/([^.\n(]{3,60})\(([A-ZĐ][A-Z0-9Đ]{1,7})\)/gu)) defs.push({ abbreviation: m[2], expansion: m[1].trim() })
  const terms = [...found.values()].sort((a, b) => b.count - a.count || a.firstAt - b.firstAt).slice(0, Math.min(Math.max(1, max), 200))
  const inconsistent = [...found.values()].filter(e => e.forms.size > 1).map(e => ({ term: e.term, forms: [...e.forms] }))
  return {
    ok: true,
    terms: terms.map(({ term, kind, count, firstAt }) => ({ term, kind, count, firstAt })),
    definitions: defs,
    inconsistent,
    note: 'Danh sách ứng viên: bạn xác nhận nghĩa. Công cụ không tự định nghĩa thuật ngữ.',
  }
}
