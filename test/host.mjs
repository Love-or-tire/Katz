/**
 * Kiểm host half mà không cần khởi động Katz: dựng ctx giả, chạy apply(), rồi
 * xác nhận prompt section, tool, route, command đều được đăng ký và tool chạy
 * được thật.
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const home = fs.mkdtempSync(path.join(os.tmpdir(), 'katz-host-'))
process.env.DSH_HOME = home

const plugin = await import('../index.js')

const sections = []
const tools = new Map()
const gates = new Map()
const routes = new Map()
const commands = new Map()

function makeCtx(state = { sections, tools, gates, routes, commands }) {
  const services = {
    systemPrompt: { section: s => { state.sections.push(s); return () => {} } },
    tools: {
      register: (definition, options) => {
        state.tools.set(definition.name, definition)
        state.gates.set(definition.name, options?.when)
        return () => {}
      },
    },
    webServer: {
      register: route => { state.routes.set(route.path, route); return () => {} },
      getOrigin: () => 'http://127.0.0.1:52107',
    },
    commands: { register: command => { state.commands.set(command.name, command); return () => {} } },
  }
  return {
    logger: { info: () => {}, warn: () => {} },
    ...services,
    get: name => services[name],
    inject(names, callback) {
      if (names.every(n => services[n] !== undefined)) callback(this)
    },
    effect(fn) {
      const dispose = fn()
      return () => { if (typeof dispose === 'function') dispose() }
    },
  }
}

plugin.apply(makeCtx(), { memoryDir: path.join(home, 'AI'), learning: 'local', officialAutoRefresh: false })

// 1. Prompt: năm section, nội dung có dấu hiệu nhận biết.
assert.equal(sections.length, 5, `phải có 5 section, nhận ${sections.length}`)
const byName = Object.fromEntries(sections.map(s => [s.name, s]))
const core = byName['katz:core'].text({})
assert.ok(core.includes('Katz'))
assert.ok(core.includes('LUẬT CỨNG'))
assert.ok(core.includes('[GIẢ ĐỊNH]'))
const method = byName['katz:method'].text({})
assert.ok(method.includes('katz_canvas'))
assert.ok(method.includes('Kế toán'), 'danh mục nghề phải nằm trong prompt')
const quality = byName['katz:quality'].text({})
assert.ok(quality.includes('katz_escalate'))
assert.ok(quality.includes('katz_audit'))
const sources = byName['katz:sources'].text({})
assert.ok(sources.includes('KHO TÀI LIỆU CHÍNH THỐNG'))
assert.ok(sources.includes('katz_source'))
assert.ok(sources.includes('vbpl'), 'phải liệt kê id nguồn chính thống')

// Tool kho tài liệu: list trả catalog thật, add nạp được văn bản nội bộ.
const listed = await tools.get('katz_source').execute({ action: 'list' })
assert.ok(listed.catalog >= 20)
const added = await tools.get('katz_source').execute({
  action: 'add',
  name: 'xac-nhan-truong',
  text: 'Trường Đại học X xác nhận sinh viên đã hoàn thành 132 tín chỉ, GPA 3.42/4.0.',
})
assert.ok(added.added.id.startsWith('school:'))
const searched = await tools.get('katz_source').execute({ action: 'search', q: 'tín chỉ' })
assert.ok(searched.hits.some(h => h.kind === 'school'), 'phải tìm được tài liệu nội bộ')

// Bộ công cụ ngành + kỹ năng đọc + áp dụng.
const kit = await tools.get('katz_toolkit').execute({ industry: 'kỹ sư xây dựng' })
assert.equal(kit.family, 'construction')
assert.ok(kit.formulas.length >= 2 && kit.checklist.length >= 4)
assert.ok(kit.specificTools.length >= 2)
const plan = await tools.get('katz_apply').execute({ industry: 'kế toán', task: 'quyết toán thuế' })
assert.equal(plan.found, true)
assert.ok(plan.steps.length >= 4 && plan.mustCheck.length >= 4)
const readResult = await tools.get('katz_read').execute({ text: 'Bên A phải thanh toán trong vòng 30 ngày. Nếu vi phạm sẽ bị phạt 50.000.000 đồng theo Điều 9.' })
assert.equal(readResult.ok, true)
assert.ok(readResult.groups.obligations.length >= 1)
assert.ok(readResult.groups.money.length >= 1)

// Năng lực phần mềm + quy trình đọc.
const sw = await tools.get('katz_software').execute({ query: 'PACS' })
assert.equal(sw.found, true)
assert.ok(sw.software.mustRead.length >= 3)
assert.ok(sw.software.units.includes('HU'))
const ro = await tools.get('katz_readout').execute({ query: 'X-quang phổi' })
assert.equal(ro.found, true)
assert.ok(ro.sequence.length >= 5)
assert.ok(ro.redFlags.length >= 1)
const comp = await tools.get('katz_competence').execute({ industry: 'bác sĩ đa khoa', target: 'xray-chest' })
assert.ok(comp.readout.sequence.length >= 5)

// Xuất bộ luật cho AI khác: 4 định dạng + hướng dẫn dán.
const exported = await tools.get('katz_export').execute({ target: 'claude' })
assert.ok(exported.text.includes('<katz_rules>'), 'bản Claude phải bọc thẻ XML')
assert.ok(exported.variants.compact.tokensEstimate < exported.variants.full.tokensEstimate)
assert.ok(exported.howTo.chatgpt.length > 10)
const compactExport = await tools.get('katz_export').execute({ target: 'compact' })
assert.ok(compactExport.chars < exported.variants.full.chars)

// 2. Tool: đủ bộ, schema hợp lệ, chạy được.
assert.deepEqual(
  [...tools.keys()].sort(),
  ['katz_apply', 'katz_ask', 'katz_audit', 'katz_brief', 'katz_canvas', 'katz_claims', 'katz_competence', 'katz_council',
    'katz_deai', 'katz_escalate', 'katz_export', 'katz_learn', 'katz_plagiarism', 'katz_providers', 'katz_read', 'katz_readout',
    'katz_recall', 'katz_software', 'katz_source', 'katz_status', 'katz_sync', 'katz_toolkit',
    'rt_compare', 'rt_hash', 'rt_js', 'rt_notes', 'rt_payload', 'rt_report', 'rt_scope', 'rt_triage', 'rt_wordlist'],
)
for (const [name, definition] of tools) {
  assert.equal(typeof definition.execute, 'function', `${name} thiếu execute`)
  assert.equal(typeof definition.output.render, 'function', `${name} thiếu render`)
  assert.equal(definition.parameters.type, 'object', `${name} parameters phải là object schema`)
}

const canvas = await tools.get('katz_canvas').execute({ industry: 'bác sĩ đa khoa' })
assert.equal(canvas.found, true)
assert.ok(canvas.frame.length >= 4)

const audited = await tools.get('katz_audit').execute({ text: 'Trong thế giới hiện nay, đây là giải pháp toàn diện và rất quan trọng.' })
assert.ok(audited.humanScore < 82)
assert.equal(audited.verdict, 'revise')

const escaped = await tools.get('katz_escalate').execute({ text: 'Nhìn chung đây là giải pháp toàn diện.', key: 'k1' })
assert.equal(escaped.pass, false)
assert.ok(escaped.directive.includes('MỘT biến'))

const { VERSION: PKG_VERSION } = await import('../lib/version.js')
const status = await tools.get('katz_status').execute({})
assert.equal(status.version, PKG_VERSION, 'version phải đọc từ package.json')
assert.equal(status.author, 'Love-or-tire')
assert.ok(process.env.KATZ_DATA_DIR ? status.store.memoryDir === process.env.KATZ_DATA_DIR : status.store.memoryDir.endsWith('AI'))

// Tool mới: de-AI, kiểm số liệu, nén, đồng bộ.
const deai = await tools.get('katz_deai').execute({
  text: 'Trong thế giới hiện nay, việc này đóng vai trò vô cùng quan trọng. Nhìn chung, hy vọng bài viết này giúp bạn. Tôi không thể tư vấn thêm. Dòng tiền giảm 12% trong quý.',
})
assert.ok(deai.after.score >= deai.before.score, 'de-AI không được làm điểm giảm')
assert.ok(deai.text.length < 200)
assert.ok(!/hy vọng bài viết này/i.test(deai.text), 'phải xoá câu hy vọng')
assert.ok(!/tôi không thể/i.test(deai.text), 'phải xoá câu từ chối')
assert.ok(deai.text.includes('12%'), 'không được xoá dữ kiện')

const claim = await tools.get('katz_claims').execute({
  text: 'Doanh thu tăng 35% trong năm 2024. Theo nghiên cứu, 68% khách hàng quay lại. [ĐO] Độ trễ p95 là 180 ms.',
})
assert.equal(claim.verdict, 'fabricated-risk')
assert.ok(claim.unlabeledCount >= 2)
const labeled = await tools.get('katz_claims').execute({ text: 'Doanh thu tăng 35%.', label: true })
assert.ok(labeled.labeledText.includes('[GIẢ ĐỊNH]'))

const compressed = await tools.get('katz_brief').execute({
  text: 'Câu một nói về dòng tiền và chi phí cố định của dự án. '.repeat(2)
    + 'Đoạn giữa lan man về thời tiết và cảm xúc cá nhân không liên quan. '
    + 'Câu cuối chốt: dòng tiền âm ở tháng thứ tư nên phải giãn tiến độ. '.repeat(2),
  maxChars: 220,
})
assert.ok(compressed.brief.length <= 320)
assert.equal(compressed.ratio <= 100, true)

const synced = await tools.get('katz_sync').execute({ push: true, pull: true })
assert.equal(synced.cloud, false, 'chưa cấu hình endpoint thì không gọi mạng')
assert.equal(synced.pull.added, 0)

await tools.get('katz_learn').execute({ kind: 'rule', answer: 'Bỏ mở bài bối cảnh, vào thẳng bảng dòng tiền.', industry: 'tài chính' })
assert.equal(fs.existsSync(path.join(process.env.KATZ_DATA_DIR ?? path.join(home, 'AI'), 'learn.jsonl')), true)
const recalled = await tools.get('katz_recall').execute({ q: 'dòng tiền' })
assert.ok(recalled.hits.length >= 1)

// 3. Route + command.
assert.ok(routes.has('/Katz-plugin/katz/api'))
assert.ok(commands.has('katz-status'))
const statusText = commands.get('katz-status').handler().text
assert.ok(statusText.includes(`Katz ${PKG_VERSION}`))

// 4. Route trả JSON cho GET và chặn method lạ.
const route = routes.get('/Katz-plugin/katz/api')
let payload
const res = {
  statusCode: 0,
  headers: {},
  setHeader(k, v) { this.headers[k] = v },
  end(body) { payload = JSON.parse(body) },
}
await route.handler({ method: 'GET', headers: {} }, res)
assert.equal(res.statusCode, 200)
assert.equal(payload.ok, true)
assert.equal(payload.config.author, 'Love-or-tire')
assert.equal(payload.config.github, 'https://github.com/Love-or-tire')

let payload405
const res405 = { statusCode: 0, headers: {}, setHeader() {}, end(body) { payload405 = JSON.parse(body) } }
await route.handler({ method: 'PUT', headers: {} }, res405)
assert.equal(res405.statusCode, 405)

// 5. Cổng redteam: mặc định tắt → when() false cho cả 9 tool.
for (const name of ['rt_scope', 'rt_wordlist', 'rt_js', 'rt_triage', 'rt_payload', 'rt_compare', 'rt_hash', 'rt_notes', 'rt_report']) {
  assert.equal(typeof gates.get(name), 'function', `${name} phải có cổng when`)
  assert.equal(await gates.get(name)(), false, `${name} phải tắt khi chưa tích`)
}
assert.equal(byName['katz:redteam'].text({}), '', 'chưa bật thì section redteam phải rỗng')

// 6. Bật redteam ở context thứ hai: cổng mở, tool chạy được thật.
const state2 = { sections: [], tools: new Map(), gates: new Map(), routes: new Map(), commands: new Map() }
plugin.apply(makeCtx(state2), {
  memoryDir: path.join(home, 'AI'),
  learning: 'local',
  officialAutoRefresh: false,
  rtEnabled: true,
  rtScope: 'lab.example.com 10.10.0.0/24',
})
const rtScope = state2.tools.get('rt_scope')
assert.equal(await state2.gates.get('rt_scope')(), true, 'tích rồi thì cổng phải mở')
const scopeHit = await rtScope.execute({ targets: ['https://lab.example.com:8443/x', '10.10.0.7', 'evil.test'] })
assert.equal(scopeHit.inScope, 2)
assert.equal(scopeHit.outOfScope.length, 1)
assert.equal(scopeHit.outOfScope[0].target, 'evil.test')

const words = await state2.tools.get('rt_wordlist').execute({ seeds: ['Cong Ty An Phat', 'anphat'], kind: 'password', limit: 60 })
assert.ok(words.count > 10)
assert.ok(words.words.some(w => /anphat/i.test(w)))

const jsDump = await state2.tools.get('rt_js').execute({
  text: 'const api="/api/v2/internal/users"; fetch("https://api.example.com/v1/login"); const k="AKIAIOSFODNN7EXAMPLE";',
})
assert.ok(jsDump.path.length >= 1)
assert.equal(jsDump.counts.key, 1)

const triaged = await state2.tools.get('rt_triage').execute({
  text: [
    '[CVE-2021-44228] [http] [critical] https://lab.example.com/api',
    '[tech-detect:nginx] [http] [info] https://lab.example.com',
    '22/tcp open ssh OpenSSH 8.2p1',
    'https://lab.example.com/admin [Status: 200, Size: 1234]',
    '[CVE-2021-44228] [http] [critical] https://lab.example.com/api',
  ].join('\n'),
})
assert.equal(triaged.total, 4, `khử được dòng trùng, nhận ${triaged.total}`)
assert.equal(triaged.counts.critical, 1)
assert.equal(triaged.rows[0].severity, 'critical')

const variants = await state2.tools.get('rt_payload').execute({ payload: '<script>alert(1)</script>', kind: 'html' })
assert.equal(variants.count >= 4, true)
const sqlVariants = await state2.tools.get('rt_payload').execute({ payload: 'union select 1,2 from users', kind: 'sql' })
assert.ok(sqlVariants.variants.some(v => v.label === 'space-to-comment'))

const diff = await state2.tools.get('rt_compare').execute({
  a: 'HTTP/1.1 403 Forbidden\r\nDate: Mon, 1 Jan 2024\r\n\r\nAccess denied',
  b: 'HTTP/1.1 403 Forbidden\r\nDate: Tue, 2 Jan 2024\r\n\r\nAccess denied',
})
assert.equal(diff.sameBody, true)
assert.equal(diff.verdict, 'giong-het')

const hash = await state2.tools.get('rt_hash').execute({ hashes: ['5f4dcc3b5aa765d61d8327deb882cf99', '$2y$10$abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0'] })
assert.equal(hash.count, 2)
assert.ok(hash.results[0].candidates.length === 2)
assert.equal(hash.results[1].type, 'bcrypt')

const note = await state2.tools.get('rt_notes').execute({ append: '- nmap -sV 10.10.0.7 → 22 open OpenSSH 8.2', tail: 20 })
assert.ok(note.tail.includes('nmap'))

const bad = await state2.tools.get('rt_report').execute({ title: 'Lỗi phân quyền', target: 'https://lab.example.com/api', severity: 'high', steps: [{ note: 'gọi API không token' }], impact: 'đọc dữ liệu người khác', fix: 'kiểm tra owner' })
assert.equal(bad.ok, false)
assert.ok(bad.missing.some(m => m.includes('steps[0]')))
const good = await state2.tools.get('rt_report').execute({
  title: 'Lỗi phân quyền', target: 'https://lab.example.com/api/users/2', severity: 'high',
  steps: [{ note: 'gọi với token user A', command: 'curl -H "Authorization: Bearer ROLE_A" https://lab.example.com/api/users/2', output: 'HTTP/1.1 200 OK ... {"id":2,"email":"b@x"}' }],
  impact: 'đọc dữ liệu người dùng khác', evidence: 'runs/idor.txt', fix: 'kiểm tra owner trước khi trả dữ liệu',
})
assert.equal(good.ok, true)
assert.ok(good.markdown.includes('curl -H'))
assert.equal((await state2.tools.get('katz_status').execute({})).version, status.version)

console.log('host ok', { sections: sections.length, tools: tools.size, redteamGated: state2.gates.size, route: [...routes.keys()][0] })
