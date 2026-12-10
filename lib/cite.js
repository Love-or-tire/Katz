/**
 * Định dạng trích dẫn từ trường do người dùng cung cấp. KHÔNG bịa trường thiếu:
 * thiếu gì thì trả `missing`. Kiểu: apa | ieee | harvard | vn (dạng phổ biến tiếng Việt).
 */
const STYLES = ['apa', 'ieee', 'harvard', 'vn']

function split(name) {
  const s = String(name).trim()
  if (s.includes(',')) { const [family, given] = s.split(',').map(t => t.trim()); return { family, given: given ?? '' } }
  const parts = s.split(/\s+/)
  return { family: parts.at(-1), given: parts.slice(0, -1).join(' ') }
}
const initials = given => given.split(/[\s-]+/).filter(Boolean).map(g => `${g[0].toUpperCase()}.`).join(' ')

function authorsText(list, style) {
  const a = (list ?? []).map(split)
  if (a.length === 0) return ''
  const fmt = {
    apa: p => `${p.family}, ${initials(p.given)}`.trim().replace(/,$/, ''),
    harvard: p => `${p.family}, ${initials(p.given)}`.trim().replace(/,$/, ''),
    ieee: p => `${initials(p.given)} ${p.family}`.trim(),
    vn: p => `${p.family} ${p.given}`.trim(),
  }[style]
  const t = a.map(fmt)
  if (style === 'ieee') return t.length > 2 ? `${t[0]} et al.` : t.join(' and ')
  if (style === 'vn') return t.length > 3 ? `${t[0]} và cs.` : t.join(', ')
  if (t.length === 1) return t[0]
  if (style === 'apa') return t.length > 20 ? `${t.slice(0, 19).join(', ')}, ... ${t.at(-1)}` : `${t.slice(0, -1).join(', ')}, & ${t.at(-1)}`
  return `${t.slice(0, -1).join(', ')} and ${t.at(-1)}`
}

const doiUrl = doi => (doi ? (/^https?:/i.test(doi) ? doi : `https://doi.org/${String(doi).replace(/^doi:\s*/i, '')}`) : '')

export function cite(input = {}) {
  const style = String(input.style ?? 'apa').toLowerCase()
  if (!STYLES.includes(style)) return { ok: false, error: `Kiểu "${input.style}" không hỗ trợ. Chỉ: ${STYLES.join(' | ')}.` }
  const type = ['book', 'journal', 'web'].includes(input.type) ? input.type : (input.container ? 'journal' : input.url && !input.publisher ? 'web' : 'book')
  const need = { book: ['authors', 'year', 'title', 'publisher'], journal: ['authors', 'year', 'title', 'container'], web: ['title', 'url'] }[type]
  const missing = need.filter(k => (Array.isArray(input[k]) ? input[k].length === 0 : !input[k]))
  const au = authorsText(input.authors, style)
  const y = input.year ?? 'n.d.'
  const link = doiUrl(input.doi) || input.url || ''
  const pages = input.pages ? String(input.pages).replace(/-/g, '–') : ''
  let text
  if (style === 'apa') {
    text = type === 'journal'
      ? `${au} (${y}). ${input.title}. ${input.container}${input.volume ? `, ${input.volume}` : ''}${input.issue ? `(${input.issue})` : ''}${pages ? `, ${pages}` : ''}.`
      : type === 'book' ? `${au} (${y}). ${input.title}. ${input.publisher}.` : `${au ? `${au} ` : ''}(${y}). ${input.title}.`
  } else if (style === 'harvard') {
    text = type === 'journal'
      ? `${au} (${y}) '${input.title}', ${input.container}${input.volume ? `, ${input.volume}` : ''}${input.issue ? `(${input.issue})` : ''}${pages ? `, pp. ${pages}` : ''}.`
      : type === 'book' ? `${au} (${y}) ${input.title}. ${input.place ? `${input.place}: ` : ''}${input.publisher}.` : `${au ? `${au} ` : ''}(${y}) ${input.title}.`
  } else if (style === 'ieee') {
    text = type === 'journal'
      ? `${au}, "${input.title}," ${input.container}${input.volume ? `, vol. ${input.volume}` : ''}${input.issue ? `, no. ${input.issue}` : ''}${pages ? `, pp. ${pages}` : ''}, ${y}.`
      : type === 'book' ? `${au}, ${input.title}. ${input.place ? `${input.place}: ` : ''}${input.publisher}, ${y}.` : `${au ? `${au}, ` : ''}"${input.title}," ${y}.`
  } else {
    text = type === 'journal'
      ? `${au} (${y}), "${input.title}", ${input.container}${input.volume ? `, tập ${input.volume}` : ''}${input.issue ? `, số ${input.issue}` : ''}${pages ? `, tr. ${pages}` : ''}.`
      : type === 'book' ? `${au} (${y}), ${input.title}, ${input.publisher}${input.place ? `, ${input.place}` : ''}.` : `${au ? `${au} ` : ''}(${y}), ${input.title}.`
  }
  if (link) text += ` ${link}`
  if (input.accessed && type === 'web') text += style === 'vn' ? ` (truy cập ${input.accessed})` : ` (accessed ${input.accessed})`
  text = text.replace(/\s+/g, ' ').replace(/ \./g, '.').replace(/\.\./g, '.').trim()
  return {
    ok: missing.length === 0, style, type, citation: text, missing,
    note: missing.length ? `Thiếu trường: ${missing.join(', ')}. Không tự điền; bổ sung từ nguồn thật.` : 'Kiểm tra lại với quy định của nơi nộp (APA 7, IEEE, Harvard biến thể theo trường).',
  }
}
