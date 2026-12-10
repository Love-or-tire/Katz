/** Thống kê mô tả xác định (không gọi model, không làm tròn ngầm). */
const MAX_N = 100000

function clean(values, name) {
  if (!Array.isArray(values) || values.length === 0) return { error: `${name} phải là mảng số, có ít nhất 1 phần tử.` }
  if (values.length > MAX_N) return { error: `${name} tối đa ${MAX_N} phần tử.` }
  const nums = values.map(Number)
  if (nums.some(v => !Number.isFinite(v))) return { error: `${name} chứa giá trị không phải số hữu hạn.` }
  return { nums }
}

function quantile(sorted, p) {
  if (sorted.length === 1) return sorted[0]
  const pos = (sorted.length - 1) * p
  const lo = Math.floor(pos)
  const hi = Math.ceil(pos)
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo)
}

export function describeData(values, options = {}) {
  const c = clean(values, 'values')
  if (c.error) return { ok: false, error: c.error }
  const x = c.nums
  const n = x.length
  const sum = x.reduce((a, b) => a + b, 0)
  const mean = sum / n
  const sorted = [...x].sort((a, b) => a - b)
  const ss = x.reduce((a, v) => a + (v - mean) ** 2, 0)
  const counts = new Map()
  for (const v of x) counts.set(v, (counts.get(v) ?? 0) + 1)
  const top = Math.max(...counts.values())
  const q1 = quantile(sorted, 0.25)
  const q3 = quantile(sorted, 0.75)
  const iqr = q3 - q1
  const out = {
    ok: true, n, sum, mean,
    median: quantile(sorted, 0.5),
    mode: top > 1 ? [...counts].filter(([, k]) => k === top).map(([v]) => v).sort((a, b) => a - b) : [],
    min: sorted[0], max: sorted[n - 1], range: sorted[n - 1] - sorted[0],
    q1, q3, iqr,
    varianceSample: n > 1 ? ss / (n - 1) : null,
    sdSample: n > 1 ? Math.sqrt(ss / (n - 1)) : null,
    variancePopulation: ss / n,
    sdPopulation: Math.sqrt(ss / n),
    outliersIqr: sorted.filter(v => v < q1 - 1.5 * iqr || v > q3 + 1.5 * iqr),
    method: 'Phân vị nội suy tuyến tính (R-7); độ lệch chuẩn mẫu dùng n-1.',
  }
  if (options.y !== undefined) {
    const r = pearson(x, options.y)
    out.pearson = r
  }
  const d = Number.isInteger(options.decimals) && options.decimals >= 0 && options.decimals <= 10 ? options.decimals : null
  if (d !== null) {
    for (const k of ['mean', 'median', 'q1', 'q3', 'iqr', 'varianceSample', 'sdSample', 'variancePopulation', 'sdPopulation']) {
      if (typeof out[k] === 'number') out[k] = Number(out[k].toFixed(d))
    }
  }
  return out
}

export function pearson(xs, ys) {
  const a = clean(xs, 'x')
  const b = clean(ys, 'y')
  if (a.error || b.error) return { ok: false, error: a.error ?? b.error }
  if (a.nums.length !== b.nums.length) return { ok: false, error: 'x và y phải cùng độ dài.' }
  if (a.nums.length < 2) return { ok: false, error: 'Cần ít nhất 2 cặp giá trị.' }
  const n = a.nums.length
  const mx = a.nums.reduce((s, v) => s + v, 0) / n
  const my = b.nums.reduce((s, v) => s + v, 0) / n
  let sxy = 0; let sxx = 0; let syy = 0
  for (let i = 0; i < n; i++) {
    const dx = a.nums[i] - mx
    const dy = b.nums[i] - my
    sxy += dx * dy; sxx += dx * dx; syy += dy * dy
  }
  if (sxx === 0 || syy === 0) return { ok: false, error: 'Một chuỗi không đổi (phương sai 0): không tính được tương quan.' }
  return { ok: true, n, r: sxy / Math.sqrt(sxx * syy), note: 'Tương quan không chứng minh quan hệ nhân quả.' }
}
