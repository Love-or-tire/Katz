/**
 * Nén văn bản thành dàn ý cực gọn để tiết kiệm token: chấm câu theo tần suất
 * thuật ngữ + vị trí, giữ câu điểm cao tới hạn ký tự, rồi trả về đúng thứ tự
 * xuất hiện ban đầu. Không gọi model, không bịa nội dung mới.
 */

const STOP = new Set([
  'cua', 'cho', 'va', 'la', 'co', 'cac', 'nhung', 'mot', 'trong', 'khi', 'thi', 'ma', 'nay',
  'do', 'ra', 'vao', 'voi', 'de', 'nhu', 'hay', 'cung', 'rat', 'hon', 'nhat', 'tren', 'duoi',
  'the', 'bi', 'duoc', 'se', 'da', 'dang', 'boi', 'tu', 'den', 'hoac', 'neu', 'vay', 'nen',
  'the', 'and', 'the', 'for', 'with', 'that', 'this', 'from', 'into', 'your',
])

function tokens(text) {
  return String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]+/g, ' ')
    .split(/\s+/)
    .filter(t => t.length > 2 && !STOP.has(t))
}

/**
 * @param {string} text - văn bản dài.
 * @param {object} options - { maxChars }.
 * @returns {object} dàn ý + tỉ lệ nén.
 */
export function brief(text, options = {}) {
  const body = String(text ?? '')
  const maxChars = Number.isFinite(options.maxChars) ? Math.max(200, options.maxChars) : 900
  const protectedBlocks = [...body.matchAll(/```[\s\S]*?```/g)].map(m => m[0])
  const prose = body.replace(/```[\s\S]*?```/g, '\n')

  const sentences = prose
    .split(/(?<=[.!?…])\s+|\n+/)
    .map((s, i) => ({ index: i, text: s.trim() }))
    .filter(s => s.text.length >= 12 && !/^[-*|#>]/.test(s.text))
  if (sentences.length === 0) {
    return { brief: body.slice(0, maxChars), ratio: Math.round((maxChars / Math.max(1, body.length)) * 100), kept: 0, total: 0 }
  }

  const freq = new Map()
  for (const sentence of sentences) {
    for (const token of tokens(sentence.text)) freq.set(token, (freq.get(token) ?? 0) + 1)
  }
  const scored = sentences.map(sentence => {
    const list = tokens(sentence.text)
    const weight = list.reduce((sum, token) => sum + (freq.get(token) ?? 0), 0) / Math.sqrt(Math.max(1, list.length))
    const positionBonus = sentence.index === 0 ? 1.35 : sentence.index >= sentences.length - 2 ? 1.1 : 1
    return { ...sentence, score: weight * positionBonus }
  })

  scored.sort((a, b) => b.score - a.score)
  const picked = []
  let size = 0
  for (const sentence of scored) {
    if (size + sentence.text.length > maxChars) continue
    picked.push(sentence)
    size += sentence.text.length
    if (size >= maxChars * 0.92) break
  }
  picked.sort((a, b) => a.index - b.index)

  // Giữ nguyên code block theo thứ tự gốc, chèn sau dàn ý nếu còn chỗ.
  const outline = picked.map(s => s.text).join(' ')
  const withCode = protectedBlocks.length > 0 && outline.length + protectedBlocks.join('').length <= maxChars * 1.4
    ? `${outline}\n\n${protectedBlocks.join('\n\n')}`
    : outline

  return {
    brief: withCode,
    ratio: Math.round((withCode.length / Math.max(1, body.length)) * 100),
    kept: picked.length,
    total: sentences.length,
    savedChars: Math.max(0, body.length - withCode.length),
  }
}
