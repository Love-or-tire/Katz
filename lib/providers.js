/**
 * Gọi nhà cung cấp AI bên ngoài theo giao thức OpenAI-compatible (và Anthropic
 * Messages). Không có SDK: chỉ fetch + timeout, để plugin không phụ thuộc gói.
 *
 * Bảo mật: khoá API chỉ nằm trong config.json cục bộ; mọi bản ghi trả về đều
 * được che khoá trước khi rời host.
 */

const DEFAULT_TIMEOUT = 45000

/** Che khoá khi in ra ngoài. */
export function maskKey(key) {
  const value = String(key ?? '')
  if (value.length <= 8) return value.length === 0 ? '' : '***'
  return `${value.slice(0, 3)}***${value.slice(-2)}`
}

/**
 * Chuẩn hoá một khai báo provider.
 * @param {object} raw - { name, baseUrl, model, apiKey, type, temperature, maxTokens }.
 * @returns {object} provider đã chuẩn hoá (apiKey giữ nguyên, chỉ ẩn khi trả ra).
 */
export function normalize(raw = {}) {
  const type = String(raw.type ?? 'openai').toLowerCase() === 'anthropic' ? 'anthropic' : 'openai'
  return {
    name: String(raw.name ?? raw.model ?? 'provider').slice(0, 40),
    type,
    baseUrl: String(raw.baseUrl ?? '').replace(/\/+$/, ''),
    model: String(raw.model ?? ''),
    apiKey: String(raw.apiKey ?? ''),
    temperature: Number.isFinite(raw.temperature) ? Math.max(0, Math.min(2, raw.temperature)) : 0.6,
    maxTokens: Number.isFinite(raw.maxTokens) ? Math.max(64, Math.min(8000, raw.maxTokens)) : 1400,
  }
}

/** Dựng URL endpoint từ baseUrl. */
export function endpointOf(provider) {
  const base = provider.baseUrl
  if (provider.type === 'anthropic') {
    return /\/v1$/.test(base) ? `${base}/messages` : `${base}/v1/messages`
  }
  return /\/v\d+$/.test(base) ? `${base}/chat/completions` : `${base}/v1/chat/completions`
}

/**
 * Gọi một provider.
 * @param {object} providerRaw - khai báo provider.
 * @param {Array<{role:string, content:string}>} messages - hội thoại.
 * @param {object} options - { timeoutMs, maxTokens, temperature, fetchImpl }.
 * @returns {Promise<object>} { ok, text, latencyMs, usage, error, provider }.
 */
export async function chat(providerRaw, messages, options = {}) {
  const provider = normalize(providerRaw)
  const doFetch = options.fetchImpl ?? globalThis.fetch
  const started = Date.now()
  const timeoutMs = Number.isFinite(options.timeoutMs) ? options.timeoutMs : DEFAULT_TIMEOUT
  const identity = { name: provider.name, model: provider.model, type: provider.type, key: maskKey(provider.apiKey) }

  if (provider.baseUrl.length === 0 || provider.model.length === 0) {
    return { ok: false, provider: identity, latencyMs: 0, error: 'thiếu baseUrl hoặc model' }
  }

  const body = provider.type === 'anthropic'
    ? {
      model: provider.model,
      max_tokens: options.maxTokens ?? provider.maxTokens,
      temperature: options.temperature ?? provider.temperature,
      system: messages.filter(m => m.role === 'system').map(m => m.content).join('\n\n'),
      messages: messages.filter(m => m.role !== 'system').map(m => ({ role: m.role, content: m.content })),
    }
    : {
      model: provider.model,
      max_tokens: options.maxTokens ?? provider.maxTokens,
      temperature: options.temperature ?? provider.temperature,
      messages,
    }

  try {
    const res = await doFetch(endpointOf(provider), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(provider.type === 'anthropic'
          ? { 'x-api-key': provider.apiKey, 'anthropic-version': '2023-06-01' }
          : { Authorization: `Bearer ${provider.apiKey}` }),
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    })
    const raw = await res.text()
    if (!res.ok) {
      return { ok: false, provider: identity, latencyMs: Date.now() - started, error: `http-${res.status}: ${raw.slice(0, 220)}` }
    }
    let json
    try {
      json = JSON.parse(raw)
    } catch {
      return { ok: false, provider: identity, latencyMs: Date.now() - started, error: 'response không phải JSON' }
    }
    const text = provider.type === 'anthropic'
      ? (json.content ?? []).map(part => part.text ?? '').join('')
      : json.choices?.[0]?.message?.content ?? ''
    if (typeof text !== 'string' || text.trim().length === 0) {
      return { ok: false, provider: identity, latencyMs: Date.now() - started, error: 'response rỗng', finish: json.choices?.[0]?.finish_reason }
    }
    return {
      ok: true,
      text: text.trim(),
      provider: identity,
      latencyMs: Date.now() - started,
      usage: json.usage ?? null,
      finish: json.choices?.[0]?.finish_reason ?? json.stop_reason,
    }
  } catch (error) {
    const timeout = String(error?.name ?? '').includes('Timeout') || /timeout/i.test(String(error?.message ?? ''))
    return {
      ok: false,
      provider: identity,
      latencyMs: Date.now() - started,
      error: timeout ? `timeout sau ${timeoutMs} ms` : String(error?.message ?? error).slice(0, 220),
    }
  }
}

/**
 * Ping nhẹ để kiểm tra khoá/model còn sống.
 * @param {object} provider - khai báo provider.
 * @param {object} options - { fetchImpl }.
 * @returns {Promise<object>} kết quả kiểm tra.
 */
export async function ping(provider, options = {}) {
  const started = Date.now()
  const result = await chat(provider, [{ role: 'user', content: 'ping' }], {
    timeoutMs: 20000,
    maxTokens: 16,
    temperature: 0,
    fetchImpl: options.fetchImpl,
  })
  return {
    ok: result.ok,
    name: result.provider.name,
    model: result.provider.model,
    key: result.provider.key,
    latencyMs: Date.now() - started,
    error: result.error,
  }
}

/** Danh sách provider đã khai báo (đã che khoá) để hiển thị. */
export function describe(providers) {
  return (Array.isArray(providers) ? providers : []).map(raw => {
    const provider = normalize(raw)
    return {
      name: provider.name,
      type: provider.type,
      model: provider.model,
      baseUrl: provider.baseUrl,
      key: maskKey(provider.apiKey),
      ready: provider.baseUrl.length > 0 && provider.model.length > 0 && provider.apiKey.length > 0,
    }
  })
}
