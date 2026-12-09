/**
 * Sửa văn AI ở mức cơ học (không gọi model): xoá câu meta/từ chối/hy vọng, thay
 * cụm sáo rỗng bằng cụm trung tính, hạ gạch dài. Mỗi lần sửa đều ghi lại id để
 * người dùng đối chiếu; phần nằm trong ``` được giữ nguyên tuyệt đối.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { audit } from './audit.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const TELLS_FILE = path.join(here, '..', 'knowledge', 'ai-tells.vi.json')

let tells
function loadTells() {
  if (tells === undefined) tells = JSON.parse(fs.readFileSync(TELLS_FILE, 'utf8'))
  return tells
}

/** Câu chứa các mẫu này bị xoá cả câu. */
const DROP_KINDS = ['openers', 'meta', 'refusals']

function splitSentences(block) {
  return block.split(/(?<=[.!?…])\s+/)
}

/**
 * Sửa một văn bản.
 * @param {string} text - bản gốc.
 * @param {object} options - { threshold, aggressive }.
 * @returns {object} bản đã sửa + nhật ký thay đổi + điểm trước/sau.
 */
export function deai(text, options = {}) {
  const data = loadTells()
  const threshold = Number.isFinite(options.threshold) ? options.threshold : 82
  const before = audit(text, { threshold })
  const blocks = String(text ?? '').split(/(```[\s\S]*?```)/g)
  const removed = []
  const replaced = []
  const kept = []

  for (const block of blocks) {
    if (block.startsWith('```')) {
      kept.push(block)
      continue
    }
    const out = []
    for (const sentence of splitSentences(block)) {
      const hitDrop = DROP_KINDS
        .flatMap(kind => (data[kind] ?? []).map(rule => ({ kind, rule })))
        .find(({ rule }) => new RegExp(rule.pattern, 'iu').test(sentence))
      if (hitDrop !== undefined) {
        removed.push({ id: hitDrop.rule.id, kind: hitDrop.kind, text: clip(sentence) })
        continue
      }
      let next = sentence
      for (const rule of data.rewrites ?? []) {
        const re = new RegExp(rule.pattern, 'giu')
        if (!re.test(next)) continue
        const applied = next.replace(re, rule.replace)
        if (applied !== next) {
          replaced.push({ id: rule.id, from: clip(next), to: clip(applied) })
          next = applied
        }
      }
      out.push(next)
    }
    kept.push(out.join(' '))
  }

  let result = kept.join('')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\s+([.,;:!?])/g, '$1')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^\s*[.,;:]\s*/gm, '')
    .trim()

  // Viết hoa đầu câu: các luật thay thế có thể để lại câu bắt đầu bằng chữ thường.
  result = result.replace(/(^|[.!?…]\s+|\n)([a-zà-ỹ])/gu, (_m, prefix, ch) => prefix + ch.toUpperCase())
  // Câu cụt chỉ còn dấu câu thì bỏ.
  result = result.replace(/(^|\s)[.,;:]+(?=\s|$)/g, '$1').replace(/\s{2,}/g, ' ').trim()

  const after = audit(result, { threshold })
  // Không bao giờ giao bản tệ hơn: điểm thấp hơn bản gốc thì trả lại bản gốc.
  if (after.humanScore < before.humanScore) {
    return {
      text: String(text ?? ''),
      improved: false,
      before: { score: before.humanScore, verdict: before.verdict },
      after: { score: after.humanScore, verdict: after.verdict },
      removed: [],
      replaced: [],
      note: 'Bản sửa không tốt hơn bản gốc; giữ nguyên bản gốc.',
    }
  }

  return {
    text: result,
    improved: after.humanScore > before.humanScore,
    before: { score: before.humanScore, verdict: before.verdict },
    after: { score: after.humanScore, verdict: after.verdict },
    removed,
    replaced,
    remaining: after.topFixes,
    note: after.verdict === 'pass' ? 'Đạt ngưỡng sau khi sửa cơ học.' : 'Vẫn dưới ngưỡng; chuyển sang vòng leo thang (katz_escalate).',
  }
}

function clip(text) {
  const clean = String(text).replace(/\s+/g, ' ').trim()
  return clean.length > 90 ? `${clean.slice(0, 87)}...` : clean
}
