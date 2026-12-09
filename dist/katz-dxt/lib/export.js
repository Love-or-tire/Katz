/**
 * Xuất bộ luật Katz ra dạng dùng được cho MỌI AI (không riêng harness này):
 * ChatGPT custom instructions, Claude project prompt, Gemini system instruction,
 * model local, hoặc dán tay. Ba định dạng: đầy đủ (markdown), bọc thẻ XML
 * (Claude), và bản nén (~1/3 độ dài) cho model nhỏ / ngữ cảnh hẹp.
 */
import fs from 'node:fs'
import path from 'node:path'
import { dataDir } from './config.js'

/** Ước lượng token thô cho tiếng Việt: ~1 token / 2.2 ký tự. */
function estimateTokens(text) {
  return Math.ceil(String(text).length / 2.2)
}

/**
 * Nén prompt: giữ mọi tiêu đề mục và gạch đầu dòng (cắt mỗi dòng còn 150 ký tự),
 * bỏ phần diễn giải dài. Dùng cho model nhỏ hoặc cửa sổ ngữ cảnh hẹp.
 * @param {string} markdown - prompt đầy đủ.
 * @param {number} maxChars - trần ký tự.
 * @returns {string} bản nén.
 */
export function compact(markdown, maxChars = 3200) {
  const kept = []
  for (const raw of String(markdown ?? '').split('\n')) {
    const line = raw.trimEnd()
    if (line.trim().length === 0) continue
    if (line.startsWith('#')) {
      kept.push(line)
      continue
    }
    if (line.startsWith('- ') || /^\d+\.\s/.test(line)) {
      kept.push(line.length > 150 ? `${line.slice(0, 147)}...` : line)
      continue
    }
    // Câu mở đầu của mỗi mục vẫn giữ một dòng.
    if (line.length <= 120) kept.push(line)
  }
  let out = ''
  for (const line of kept) {
    if (out.length + line.length + 1 > maxChars) break
    out += `${line}\n`
  }
  return out.trim()
}

/**
 * Đóng gói prompt theo đích sử dụng.
 * @param {object} input - { markdown, persona, author, version, target }.
 * @returns {object} các biến thể + đường dẫn file đã ghi.
 */
export function pack(input = {}) {
  const markdown = String(input.markdown ?? '').trim()
  const persona = input.persona ?? 'Katz'
  const meta = `<!-- ${persona} v${input.version ?? '2.0.0'} · tác giả ${input.author ?? 'Love-or-tire'} · https://github.com/Love-or-tire -->`
  const compacted = compact(markdown)
  const xml = [
    `<${persona.toLowerCase()}_rules>`,
    markdown,
    `</${persona.toLowerCase()}_rules>`,
    '',
    'Áp dụng toàn bộ luật trên cho mọi câu trả lời tiếp theo. Không nhắc lại luật cho người dùng.',
  ].join('\n')
  const chatgpt = [
    'Bạn là trợ lý đã được cấu hình luật Katz. Dán phần dưới vào ô "Custom instructions" (mục "How would you like the model to respond").',
    '',
    markdown,
  ].join('\n')

  const dir = path.join(dataDir(), 'export')
  fs.mkdirSync(dir, { recursive: true })
  const files = {
    full: path.join(dir, 'katz.prompt.md'),
    claude: path.join(dir, 'katz.prompt.claude.xml'),
    compact: path.join(dir, 'katz.prompt.compact.md'),
    chatgpt: path.join(dir, 'katz.chatgpt-instructions.txt'),
  }
  fs.writeFileSync(files.full, `${meta}\n\n${markdown}\n`, 'utf8')
  fs.writeFileSync(files.claude, `${meta}\n\n${xml}\n`, 'utf8')
  fs.writeFileSync(files.compact, `${meta}\n\n${compacted}\n`, 'utf8')
  fs.writeFileSync(files.chatgpt, `${chatgpt}\n`, 'utf8')

  const target = String(input.target ?? 'any').toLowerCase()
  const text = target === 'claude' ? xml
    : target === 'chatgpt' ? chatgpt
      : target === 'compact' || target === 'small' ? compacted
        : markdown

  return {
    target,
    text,
    chars: text.length,
    tokensEstimate: estimateTokens(text),
    variants: {
      full: { chars: markdown.length, tokensEstimate: estimateTokens(markdown), file: files.full },
      claude: { chars: xml.length, tokensEstimate: estimateTokens(xml), file: files.claude },
      compact: { chars: compacted.length, tokensEstimate: estimateTokens(compacted), file: files.compact },
      chatgpt: { chars: chatgpt.length, tokensEstimate: estimateTokens(chatgpt), file: files.chatgpt },
    },
    howTo: {
      chatgpt: 'Settings → Personalization → Custom instructions → dán bản chatgpt',
      claude: 'Project → Instructions → dán bản claude (đã bọc thẻ XML)',
      gemini: 'Gems → Instructions, hoặc API system_instruction: dán bản full',
      local: 'Ollama/LM Studio/vLLM: system prompt = bản compact nếu context < 8k',
      api: 'Bất kỳ OpenAI-compatible: system message = bản full',
    },
  }
}
