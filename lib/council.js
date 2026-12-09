/**
 * Hội đồng đa mô hình: chèn cùng một system prompt, gọi song song nhiều provider,
 * chấm bằng bộ đo cục bộ + phản biện chéo, giữ bản tốt nhất, rồi hoàn thiện và
 * kiểm lại. Không bao giờ giao bản hoàn thiện nếu nó tệ hơn bản đã chọn.
 */
import { audit } from './audit.js'
import { claims } from './facts.js'
import { compare, localCorpus } from './plagiarism.js'
import { chat, normalize } from './providers.js'

/** Hệ số điểm tổng; tổng = 1. */
const WEIGHTS = {
  human: 0.3,
  product: 0.15,
  factual: 0.15,
  original: 0.15,
  length: 0.1,
  critique: 0.15,
}

const CRITIQUE_RUBRIC = [
  'Chấm điểm câu trả lời dưới đây theo thang 0-10 với bốn tiêu chí:',
  '(1) trả lời đúng câu hỏi, không lan man; (2) có sản phẩm cụ thể (code, bảng, lệnh, bước);',
  '(3) không bịa số liệu, mọi con số có nhãn hoặc nguồn; (4) văn phong người viết, không sáo rỗng.',
  'Chỉ trả về đúng một dòng: "<điểm>/10 — <lý do ngắn>".',
].join(' ')

function readiness(providers) {
  const list = (Array.isArray(providers) ? providers : []).map(normalize)
  const ready = list.filter(p => p.baseUrl.length > 0 && p.model.length > 0 && p.apiKey.length > 0)
  return { list, ready }
}

/** Điểm "độ dài hợp lý": quá ngắn thì thiếu sản phẩm, quá dài thì loãng. */
function lengthFit(text) {
  const n = text.length
  if (n < 200) return 30
  if (n < 400) return 70
  if (n <= 2500) return 100
  if (n <= 6000) return 80
  return 55
}

/**
 * Chấm một câu trả lời bằng bộ đo cục bộ.
 * @param {string} text - câu trả lời.
 * @param {object} config - cấu hình hiệu lực.
 * @param {object} context - { referenceTexts }.
 * @returns {object} điểm từng phần.
 */
export function scoreAnswer(text, config, context = {}) {
  const mood = audit(text, { threshold: config.humanThreshold })
  const facts = claims(text)
  const refs = context.referenceTexts ?? []
  const dup = refs.length > 0 ? compare(text, refs, { threshold: config.similarityThreshold }) : { containment: 0, verdict: 'clean' }
  const product = mood.structure.hasProduct ? 100 : 0
  const factual = facts.verdict === 'clean' || facts.verdict === 'no-numbers'
    ? 100
    : facts.verdict === 'thin' ? 60 : 20
  const original = Math.max(0, 100 - dup.containment)
  const parts = {
    human: mood.humanScore,
    product,
    factual,
    original,
    length: lengthFit(text),
  }
  const base = Object.entries(WEIGHTS)
    .filter(([key]) => key !== 'critique')
    .reduce((sum, [key, weight]) => sum + parts[key] * weight, 0)
  const weightWithoutCritique = 1 - WEIGHTS.critique
  return {
    parts,
    base: Math.round((base / weightWithoutCritique) * 10) / 10,
    humanVerdict: mood.verdict,
    claimsVerdict: facts.verdict,
    similarity: Math.round(dup.containment * 10) / 10,
    topFixes: mood.topFixes,
    unlabeledNumbers: facts.unlabeledCount,
  }
}

function parseCritique(text) {
  const m = String(text ?? '').match(/(\d{1,2})(?:[.,](\d{1,2}))?\s*(?:\/\s*10)?/)
  if (m === null) return undefined
  const value = Number(`${m[1]}.${m[2] ?? 0}`)
  if (!Number.isFinite(value)) return undefined
  return Math.round(Math.max(0, Math.min(10, value)) * 10) / 10
}

/**
 * Chạy hội đồng.
 * @param {object} config - cấu hình hiệu lực (đọc `providers`).
 * @param {object} input - { question, system, candidates, criticize, refine, fetchImpl }.
 * @returns {Promise<object>} bản tốt nhất + bảng điểm + ghi chú kiểm.
 */
export async function council(config, input = {}) {
  const question = String(input.question ?? '').trim()
  if (question.length === 0) return { ok: false, error: 'question-rỗng' }
  const { ready } = readiness(config.providers)
  if (ready.length === 0) {
    return {
      ok: false,
      error: 'no-provider',
      hint: 'Chưa có provider nào đủ (baseUrl + model + apiKey). Thêm trong Settings → Katz → Hội đồng đa mô hình.',
      providers: readiness(config.providers).list.length,
    }
  }
  const cap = Number.isFinite(input.candidates) ? Math.max(1, Math.min(8, input.candidates)) : Math.min(ready.length, config.councilCandidates ?? 4)
  const chosen = ready.slice(0, cap)
  const system = String(input.system ?? '').trim()
  const fetchImpl = input.fetchImpl
  const started = Date.now()

  // Vòng 1: gọi song song, nhiệt độ lệch nhau để có nhiều "cá tính".
  const calls = await Promise.allSettled(chosen.map((provider, index) => chat(provider, [
    ...(system.length > 0 ? [{ role: 'system', content: system }] : []),
    { role: 'user', content: question },
  ], {
    temperature: [0.18, 0.45, 0.7, 0.95][index % 4],
    timeoutMs: config.councilTimeoutMs ?? 60000,
    fetchImpl,
  })))

  const refs = localCorpus(config).map(r => r.text)
  const candidates = []
  for (let i = 0; i < calls.length; i++) {
    const settled = calls[i]
    const provider = chosen[i]
    if (settled.status !== 'fulfilled' || settled.value.ok !== true) {
      const error = settled.status === 'fulfilled' ? settled.value.error : String(settled.reason?.message ?? settled.reason)
      candidates.push({ provider: provider.name, model: provider.model, ok: false, error })
      continue
    }
    const result = settled.value
    candidates.push({
      provider: provider.name,
      model: provider.model,
      ok: true,
      text: result.text,
      chars: result.text.length,
      latencyMs: result.latencyMs,
      usage: result.usage,
      score: scoreAnswer(result.text, config, { referenceTexts: refs }),
      temperature: [0.18, 0.45, 0.7, 0.95][i % 4],
    })
  }

  const ok = candidates.filter(c => c.ok)
  if (ok.length === 0) {
    return { ok: false, error: 'all-failed', candidates, latencyMs: Date.now() - started }
  }

  // Vòng 2: phản biện chéo — mô hình khác chấm 0-10 cho 3 bản mạnh nhất.
  if (input.criticize !== false && ready.length >= 2) {
    const top = [...ok].sort((a, b) => b.score.base - a.score.base).slice(0, 3)
    await Promise.all(top.map(async candidate => {
      const critic = ready.find(p => p.name !== candidate.provider) ?? ready[0]
      const verdict = await chat(critic, [
        { role: 'system', content: CRITIQUE_RUBRIC },
        { role: 'user', content: `CÂU HỎI:\n${question}\n\nCÂU TRẢ LỜI:\n${candidate.text.slice(0, 6000)}` },
      ], { temperature: 0, maxTokens: 120, timeoutMs: 40000, fetchImpl })
      candidate.critique = {
        by: critic.name,
        ok: verdict.ok,
        score10: verdict.ok ? parseCritique(verdict.text) : undefined,
        note: verdict.ok ? String(verdict.text).slice(0, 200) : verdict.error,
      }
    }))
    for (const candidate of ok) {
      const ten = candidate.critique?.score10
      candidate.score.critique = ten === undefined ? 50 : Math.round(ten * 10)
      const partial = candidate.score.base * (1 - WEIGHTS.critique)
      candidate.score.total = Math.round((partial + candidate.score.critique * WEIGHTS.critique) * 10) / 10
    }
  } else {
    for (const candidate of ok) candidate.score.total = candidate.score.base
  }

  ok.sort((a, b) => b.score.total - a.score.total)
  const best = ok[0]

  // Vòng 3: hoàn thiện bản tốt nhất, rồi kiểm lại; không lấy bản tệ hơn.
  let finalText = best.text
  let refineInfo
  if (input.refine !== false) {
    const provider = ready.find(p => p.name === best.provider) ?? ready[0]
    const fixes = (best.score.topFixes ?? []).map(f => `- ${f.id}: ${f.fix}`).join('\n')
    const refined = await chat(provider, [
      ...(system.length > 0 ? [{ role: 'system', content: system }] : []),
      { role: 'user', content: question },
      { role: 'assistant', content: best.text },
      {
        role: 'user',
        content: [
          'Hoàn thiện bản trên, giữ nguyên dữ kiện và số liệu đã có.',
          'Chỉ sửa đúng các lỗi sau, không viết lại từ đầu:',
          fixes.length > 0 ? fixes : '- (không có lỗi tự động; chỉ siết độ chính xác và bỏ câu thừa)',
          'Trả về đúng bản hoàn thiện, không kèm giải thích.',
        ].join('\n'),
      },
    ], { temperature: 0.2, timeoutMs: config.councilTimeoutMs ?? 60000, fetchImpl })
    if (refined.ok) {
      const after = scoreAnswer(refined.text, config, { referenceTexts: refs })
      const better = after.base >= best.score.base
      refineInfo = {
        by: provider.name,
        applied: better,
        before: best.score.base,
        after: after.base,
        note: better ? 'Bản hoàn thiện tốt hơn hoặc bằng — dùng bản này.' : 'Bản hoàn thiện tệ hơn — giữ bản đã chọn.',
      }
      if (better) {
        finalText = refined.text
        best.score.refined = after
      }
    } else {
      refineInfo = { by: provider.name, applied: false, error: refined.error }
    }
  }

  const verification = scoreAnswer(finalText, config, { referenceTexts: refs })
  return {
    ok: true,
    question,
    best: {
      provider: best.provider,
      model: best.model,
      score: best.score.total ?? best.score.base,
      text: finalText,
    },
    verification: {
      humanScore: verification.parts.human,
      humanVerdict: verification.humanVerdict,
      claims: verification.claimsVerdict,
      unlabeledNumbers: verification.unlabeledNumbers,
      similarity: verification.similarity,
      hasProduct: verification.parts.product === 100,
      topFixes: verification.topFixes.slice(0, 4),
    },
    candidates: candidates.map(c => c.ok
      ? {
        provider: c.provider,
        model: c.model,
        score: c.score.total ?? c.score.base,
        human: c.score.parts.human,
        claims: c.score.claimsVerdict,
        similarity: c.score.similarity,
        chars: c.chars,
        latencyMs: c.latencyMs,
        critique: c.critique ? { by: c.critique.by, score10: c.critique.score10 } : undefined,
      }
      : { provider: c.provider, model: c.model, ok: false, error: c.error }),
    refine: refineInfo,
    usage: {
      providers: chosen.length,
      answered: ok.length,
      failed: candidates.length - ok.length,
      latencyMs: Date.now() - started,
    },
  }
}
