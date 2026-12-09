/**
 * katz-mcp — client half.
 *
 * Một trang trong Settings > "Katz": chỉnh cấu hình (ngưỡng kiểm
 * duyệt, chế độ học, đám mây), chạy thử bộ dò văn phong trên đoạn văn dán vào,
 * và xem sổ học. Cuối trang ghi tên tác giả + đường dẫn GitHub.
 */
window.__ModuleLoader__.load({
  id: 'katz-mcp',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useCallback } = React

    const API = '/Katz-plugin/katz/api'

    const S = {
      wrap: { display: 'flex', flexDirection: 'column', gap: 18, padding: '4px 2px 24px', fontSize: 13, lineHeight: 1.55 },
      card: { border: '1px solid rgba(127,127,127,.28)', borderRadius: 10, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 12 },
      title: { fontSize: 13, fontWeight: 600, letterSpacing: '.01em', margin: 0 },
      hint: { fontSize: 12, opacity: 0.65, margin: 0 },
      row: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 },
      rowLabel: { display: 'flex', flexDirection: 'column', gap: 2, maxWidth: '62%' },
      input: { background: 'transparent', color: 'inherit', border: '1px solid rgba(127,127,127,.4)', borderRadius: 7, padding: '6px 9px', fontSize: 13, minWidth: 120 },
      select: { background: 'transparent', color: 'inherit', border: '1px solid rgba(127,127,127,.4)', borderRadius: 7, padding: '6px 9px', fontSize: 13 },
      check: { width: 16, height: 16, accentColor: '#e0789c', cursor: 'pointer' },
      textarea: { background: 'transparent', color: 'inherit', border: '1px solid rgba(127,127,127,.4)', borderRadius: 8, padding: 10, fontSize: 13, minHeight: 96, resize: 'vertical', fontFamily: 'inherit', width: '100%' },
      btn: { border: '1px solid rgba(127,127,127,.45)', borderRadius: 7, background: 'rgba(224,120,156,.14)', color: 'inherit', padding: '6px 13px', fontSize: 12.5, cursor: 'pointer' },
      btnGhost: { border: '1px solid rgba(127,127,127,.35)', borderRadius: 7, background: 'transparent', color: 'inherit', padding: '6px 12px', fontSize: 12.5, cursor: 'pointer' },
      bar: { height: 6, borderRadius: 3, background: 'rgba(127,127,127,.22)', overflow: 'hidden' },
      barFill: score => ({ height: '100%', width: `${Math.max(0, Math.min(100, score))}%`, background: score >= 82 ? '#3fbf7f' : score >= 60 ? '#e0a44c' : '#e0575b' }),
      mono: { fontFamily: 'ui-monospace,SFMono-Regular,Menlo,monospace', fontSize: 11.5, whiteSpace: 'pre-wrap', wordBreak: 'break-word', opacity: 0.8 },
      footer: { borderTop: '1px solid rgba(127,127,127,.25)', paddingTop: 12, fontSize: 12, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', opacity: 0.8 },
      link: { color: '#e0789c', textDecoration: 'none' },
      pill: { border: '1px solid rgba(127,127,127,.3)', borderRadius: 999, padding: '2px 9px', fontSize: 11.5 },
    }

    /** Mỗi dòng provider: name|baseUrl|model|apiKey[|type] */
    function formatProviders(list) {
      return (Array.isArray(list) ? list : [])
        .map(p => [p.name ?? '', p.baseUrl ?? '', p.model ?? '', p.apiKey ?? '', p.type && p.type !== 'openai' ? p.type : '']
          .join('|').replace(/\|+$/, ''))
        .join('\n')
    }

    function parseProviders(text) {
      return String(text ?? '')
        .split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0 && !line.startsWith('#'))
        .map(line => {
          const [name, baseUrl, model, apiKey, type] = line.split('|').map(part => part.trim())
          return { name: name || model || 'provider', baseUrl, model, apiKey, ...(type ? { type } : {}) }
        })
        .filter(p => p.baseUrl && p.model && p.apiKey)
    }

    const FIELDS = [      { key: 'enabled', label: 'Bật Katz', hint: 'Tắt là rút toàn bộ prompt + tool khỏi phiên.', type: 'bool' },
      { key: 'injectPrompt', label: 'Tiêm system prompt', hint: 'Ghim vai, luật cứng, khung canvas, kỷ luật chống bịa và quy trình kiểm duyệt.', type: 'bool' },
      { key: 'learning', label: 'Chế độ học', hint: 'off = không ghi · local = lưu Downloads/AI · cloud = lưu + đẩy lên endpoint.', type: 'select', options: [['off', 'Tắt'], ['local', 'Cục bộ'], ['cloud', 'Cục bộ + đám mây']] },
      { key: 'humanThreshold', label: 'Ngưỡng giống người (0–100)', hint: 'Điểm dưới ngưỡng thì vòng leo thang bắt sửa tiếp.', type: 'number' },
      { key: 'similarityThreshold', label: 'Ngưỡng trùng lặp (%)', hint: 'Trùng 5-gram vượt ngưỡng thì coi là đạo văn, phải đổi cấu trúc.', type: 'number' },
      { key: 'escalationRounds', label: 'Số vòng leo thang tối đa', hint: 'Chạm trần thì giao bản gần nhất kèm chỗ hỏng và cách kiểm.', type: 'number' },
      { key: 'cloudEndpoint', label: 'Endpoint đám mây', hint: 'POST JSON {source, batch}. Bỏ trống thì chỉ ghi cục bộ.', type: 'text' },
      { key: 'cloudToken', label: 'Token đám mây', hint: 'Gửi trong Authorization: Bearer. Đã lưu thì hiện ***.', type: 'password' },
    ]

    function Flag({ label, children }) {
      return h('div', { style: S.row }, h('span', { style: S.rowLabel }, label), children)
    }

    function Row({ field, value, onChange, hint }) {
      const label = h('div', { style: S.rowLabel }, h('span', null, field.label), field.hint ?? hint ? h('span', { style: S.hint }, field.hint) : null)
      if (field.type === 'bool') {
        return h('label', { style: S.row }, label, h('input', {
          type: 'checkbox', checked: Boolean(value), style: S.check,
          onChange: e => onChange(field.key, e.target.checked),
        }))
      }
      if (field.type === 'select') {
        return h('label', { style: S.row }, label, h('select', {
          style: S.select, value: value ?? '', onChange: e => onChange(field.key, e.target.value),
        }, field.options.map(([v, text]) => h('option', { key: v, value: v }, text))))
      }
      return h('label', { style: S.row }, label, h('input', {
        type: field.type === 'number' ? 'number' : field.type === 'password' ? 'password' : 'text',
        style: { ...S.input, width: 220 }, value: value ?? '',
        onChange: e => onChange(field.key, field.type === 'number' ? Number(e.target.value) : e.target.value),
      }))
    }

    function KatzSection() {
      const [config, setConfig] = useState(undefined)
      const [store, setStore] = useState({})
      const [version, setVersion] = useState('')
      const [busy, setBusy] = useState(false)
      const [note, setNote] = useState('')
      const [sample, setSample] = useState('')
      const [report, setReport] = useState(undefined)
      const [rewrite, setRewrite] = useState(undefined)
      const [claimReport, setClaimReport] = useState(undefined)
      const [sources, setSources] = useState(undefined)
      const [sourceQuery, setSourceQuery] = useState('')
      const [sourceHits, setSourceHits] = useState(undefined)
      const [docName, setDocName] = useState('')
      const [docText, setDocText] = useState('')
      const [rtInfo, setRtInfo] = useState(undefined)
      const [rtNote, setRtNote] = useState('')
      const [providerText, setProviderText] = useState('')
      const [providerTest, setProviderTest] = useState(undefined)
      const [councilQ, setCouncilQ] = useState('')
      const [councilResult, setCouncilResult] = useState(undefined)
      const [kitIndustry, setKitIndustry] = useState('')
      const [kitResult, setKitResult] = useState(undefined)
      const [readText, setReadText] = useState('')
      const [readResult, setReadResult] = useState(undefined)
      const [softwareQuery, setSoftwareQuery] = useState('')
      const [softwareResult, setSoftwareResult] = useState(undefined)
      const [readoutQuery, setReadoutQuery] = useState('')
      const [readoutResult, setReadoutResult] = useState(undefined)

      const load = useCallback(async () => {
        try {
          const res = await fetch(API, { credentials: 'same-origin' })
          const json = await res.json()
          if (json?.ok) {
            setConfig(json.config)
            setProviderText(formatProviders(json.config?.providers))
            setStore(json.store ?? {})
            setVersion(json.version ?? '')
          } else {
            setNote(`Không đọc được cấu hình: ${json?.error ?? res.status}`)
          }
        } catch (error) {
          setNote(`Lỗi gọi host: ${String(error?.message ?? error)}`)
        }
      }, [])

      useEffect(() => { void load() }, [load])

      const call = useCallback(async (body) => {
        setBusy(true)
        setNote('')
        try {
          const res = await fetch(API, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify(body),
          })
          const json = await res.json()
          if (!json?.ok) setNote(`Lỗi: ${json?.error ?? res.status}`)
          return json
        } catch (error) {
          setNote(`Lỗi: ${String(error?.message ?? error)}`)
          return undefined
        } finally {
          setBusy(false)
        }
      }, [])

      const onChange = useCallback((key, value) => {
        setConfig(current => ({ ...(current ?? {}), [key]: value }))
      }, [])

      const save = useCallback(async () => {
        const payload = { ...(config ?? {}), providers: parseProviders(providerText) }
        const json = await call({ action: 'save', config: payload })
        if (json?.ok) {
          setConfig(json.config)
          setProviderText(formatProviders(json.config?.providers))
          setStore(json.store ?? {})
          setNote(`Đã lưu cấu hình${payload.providers.length > 0 ? ` · ${payload.providers.length} provider` : ''}.`)
        }
      }, [call, config, providerText])

      const runAudit = useCallback(async () => {
        const json = await call({ action: 'audit', text: sample })
        if (json?.ok) setReport(json.report)
      }, [call, sample])

      const runDeai = useCallback(async () => {
        const json = await call({ action: 'deai', text: sample })
        if (json?.ok) {
          setRewrite(json.result)
          if (json.result?.text) setSample(json.result.text)
        }
      }, [call, sample])

      const runClaims = useCallback(async () => {
        const json = await call({ action: 'claims', text: sample })
        if (json?.ok) setClaimReport(json.report)
      }, [call, sample])

      const sync = useCallback(async () => {
        const json = await call({ action: 'sync' })
        if (json?.ok) {
          setStore(json.store ?? {})
          setNote(`Đồng bộ: đẩy ${json.push?.sent ?? 0}, kéo ${json.pull?.added ?? 0} tri thức mới.`)
        }
      }, [call])

      const loadSources = useCallback(async () => {
        try {
          const res = await fetch(API, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({ action: 'sources' }),
          })
          const json = await res.json()
          if (json?.ok) setSources(json)
        } catch (error) {
          setNote(`Lỗi kho tài liệu: ${String(error?.message ?? error)}`)
        }
      }, [])

      const refreshSources = useCallback(async () => {
        const json = await call({ action: 'sourceRefresh', force: true })
        if (json?.ok) {
          setNote(`Cập nhật kho: ${json.ok}/${json.refreshed} nguồn lấy được, ${json.failed} lỗi, ${json.skipped} bỏ qua theo nhịp.`)
          await loadSources()
        }
      }, [call, loadSources])

      const searchSources = useCallback(async () => {
        const json = await call({ action: 'sourceSearch', q: sourceQuery })
        if (json?.ok) setSourceHits(json.hits ?? [])
      }, [call, sourceQuery])

      const addDoc = useCallback(async () => {
        const json = await call({ action: 'sourceAdd', name: docName, text: docText })
        if (json?.ok) {
          setDocName('')
          setDocText('')
          setNote(`Đã nạp tài liệu nội bộ: ${json.doc?.name ?? ''}`)
          await loadSources()
        }
      }, [call, docName, docText, loadSources])

      const loadRt = useCallback(async () => {
        try {
          const res = await fetch(API, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({ action: 'rtInfo' }),
          })
          const json = await res.json()
          if (json?.ok) setRtInfo(json)
        } catch (error) {
          setNote(`Lỗi redteam: ${String(error?.message ?? error)}`)
        }
      }, [])

      const addNote = useCallback(async () => {
        const json = await call({ action: 'rtNotes', append: rtNote, tail: 60 })
        if (json?.ok) {
          setRtNote('')
          await loadRt()
          setNote('Đã ghi biên bản redteam.')
        }
      }, [call, rtNote, loadRt])

      // Hai effect nạp phụ đặt sau khi hook tương ứng đã khai báo (tránh TDZ).
      useEffect(() => { void loadSources() }, [loadSources])
      useEffect(() => { void loadRt() }, [loadRt])

      const testProviders = useCallback(async () => {
        const json = await call({ action: 'providerTest' })
        if (json?.ok) {
          setProviderTest(json)
          setNote(`Kiểm tra kết nối: ${json.alive}/${json.count} provider sống.`)
        }
      }, [call])

      const runCouncil = useCallback(async () => {
        setCouncilResult(undefined)
        const json = await call({ action: 'councilAsk', question: councilQ })
        if (json?.result) setCouncilResult(json.result)
      }, [call, councilQ])

      const lookupKit = useCallback(async () => {
        const json = await call({ action: 'toolkit', industry: kitIndustry })
        if (json?.ok) setKitResult(json)
      }, [call, kitIndustry])

      const readDoc = useCallback(async () => {
        const json = await call({ action: 'read', text: readText })
        if (json?.ok) setReadResult(json)
      }, [call, readText])

      const lookupSoftware = useCallback(async () => {
        const json = await call({ action: 'software', query: softwareQuery })
        if (json?.ok) setSoftwareResult(json)
      }, [call, softwareQuery])

      const lookupReadout = useCallback(async () => {
        const json = await call({ action: 'readout', query: readoutQuery })
        if (json?.ok) setReadoutResult(json)
      }, [call, readoutQuery])

      const flush = useCallback(async () => {
        const json = await call({ action: 'flush' })
        if (json?.ok) {
          setStore(json.store ?? {})
          setNote(`Đã đẩy ${json.sent ?? 0} mẩu lên đám mây, ${json.failed ?? 0} mẩu lỗi.`)
        }
      }, [call])

      if (config === undefined) {
        return h('div', { style: S.wrap }, h('p', { style: S.hint }, note || 'Đang nạp cấu hình Katz...'))
      }

      return h('div', { style: S.wrap },
        h('div', { style: S.card },
          h('p', { style: S.title }, 'Katz'),
          h('p', { style: S.hint }, 'Lõi sản phẩm đa ngành: khung canvas theo nghề, kiểm duyệt văn phong chống AI, chống đạo văn, tự leo thang debug, sổ học cục bộ/đám mây.'),
          FIELDS.map(field => h(Row, { key: field.key, field, value: config[field.key], onChange })),
        ),

        h('div', { style: S.card },
          h('p', { style: S.title }, 'Sổ học'),
          h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 8 } },
            h('span', { style: S.pill }, `Đã học: ${store.learned ?? 0}`),
            h('span', { style: S.pill }, `Chờ đẩy: ${store.queued ?? 0}`),
            h('span', { style: S.pill }, `Corpus: ${store.corpus ?? 0}`),
            h('span', { style: S.pill }, `Chế độ: ${config.learning}`),
          ),
          h('p', { style: S.mono }, `Bộ nhớ: ${store.memoryDir ?? config.memoryDir ?? ''}`),
          h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
            h('button', { style: S.btnGhost, disabled: busy, onClick: flush }, 'Đẩy hàng đợi'),
            h('button', { style: S.btnGhost, disabled: busy, onClick: sync }, 'Đồng bộ (push + pull)'),
            h('button', { style: S.btnGhost, disabled: busy, onClick: load }, 'Làm mới'),
          ),
        ),

        h('div', { style: S.card },
          h('p', { style: S.title }, 'Chạy thử bộ dò văn phong'),
          h('p', { style: S.hint }, `Dán một đoạn văn để chấm điểm giống người (ngưỡng ${config.humanThreshold}); "Sửa văn AI" xoá cơ học câu sáo rỗng — rẻ hơn viết lại.`),
          h('textarea', { style: S.textarea, value: sample, onChange: e => setSample(e.target.value), placeholder: 'Dán bản viết vào đây...' }),
          h('div', { style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' } },
            h('button', { style: S.btn, disabled: busy || sample.trim().length === 0, onClick: runAudit }, 'Chấm điểm'),
            h('button', { style: S.btnGhost, disabled: busy || sample.trim().length === 0, onClick: runDeai }, 'Sửa văn AI'),
            h('button', { style: S.btnGhost, disabled: busy || sample.trim().length === 0, onClick: runClaims }, 'Kiểm số liệu'),
            report ? h('span', { style: { ...S.pill, borderColor: 'rgba(127,127,127,.4)' } }, `${report.humanScore}/100 · ${report.verdict}`) : null,
            claimReport ? h('span', { style: { ...S.pill, borderColor: 'rgba(127,127,127,.4)' } }, `số: ${claimReport.verdict} · thiếu nhãn ${claimReport.unlabeledCount}`) : null,
          ),
          rewrite ? h('p', { style: S.hint }, `Sửa văn AI: ${rewrite.before.score} → ${rewrite.after.score} điểm · xoá ${rewrite.removed.length} câu · thay ${rewrite.replaced.length} cụm. ${rewrite.note}`) : null,
          report ? h('div', { style: { display: 'flex', flexDirection: 'column', gap: 8 } },
            h('div', { style: S.bar }, h('div', { style: S.barFill(report.humanScore) })),
            report.flags.length === 0
              ? h('p', { style: S.hint }, 'Không phát hiện dấu hiệu văn AI nào.')
              : h('ul', { style: { margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4 } },
                report.flags.slice(0, 12).map(f => h('li', { key: f.id }, h('span', { style: { fontWeight: 600 } }, `${f.id} ×${f.count}`), ` — ${f.fix}`))),
          ) : null,
          claimReport && claimReport.unlabeledCount > 0
            ? h('ul', { style: { margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4 } },
              claimReport.unlabeled.slice(0, 6).map((u, i) => h('li', { key: i }, h('span', { style: { fontWeight: 600 } }, u.numbers.join(' · ')), ` — ${u.sentence}`)))
            : null,
        ),

        note ? h('p', { style: S.hint }, note) : null,

        h('div', { style: S.card },
          h('p', { style: S.title }, 'Kho tài liệu chính thống'),
          h('p', { style: S.hint }, 'Danh mục cổng thông tin đi kèm plugin. Bản lấy về lưu cục bộ (có sha256 + thời điểm) nên phiên mới đọc thẳng từ đĩa; mỗi nguồn tự làm mới theo nhịp.'),
          h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 8 } },
            h('span', { style: S.pill }, `Catalog: ${sources?.catalog ?? 0}`),
            h('span', { style: S.pill }, `Đã lấy: ${sources?.cached ?? 0}`),
            h('span', { style: S.pill }, `Nội bộ: ${sources?.local ?? 0}`),
            h('span', { style: S.pill }, `Lỗi: ${sources?.failed ?? 0}`),
            h('span', { style: S.pill }, `Mới nhất: ${String(sources?.newest ?? '—').slice(0, 10)}`),
          ),
          sources?.sources?.length > 0
            ? h('ul', { style: { margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 2, maxHeight: 180, overflow: 'auto' } },
              sources.sources.slice(0, 30).map(row => h('li', { key: row.id },
                h('span', { style: { fontWeight: 600 } }, row.name),
                ` · ${row.kind} · ${row.status} · ${String(row.fetchedAt ?? '').slice(0, 10)} · ${row.chars} ký tự`)))
            : h('p', { style: S.hint }, 'Chưa có bản nào — bấm "Cập nhật ngay" để lấy từ cổng thông tin.'),
          h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
            h('button', { style: S.btnGhost, disabled: busy, onClick: refreshSources }, 'Cập nhật ngay'),
            h('input', { style: { ...S.input, width: 200 }, value: sourceQuery, placeholder: 'tìm trong kho...', onChange: e => setSourceQuery(e.target.value) }),
            h('button', { style: S.btnGhost, disabled: busy || sourceQuery.trim().length === 0, onClick: searchSources }, 'Tìm'),
          ),
          sourceHits
            ? (sourceHits.length === 0
              ? h('p', { style: S.hint }, 'Không có kết quả trong bản đã lấy.')
              : h('ul', { style: { margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4 } },
                sourceHits.map(hit => h('li', { key: hit.id }, h('span', { style: { fontWeight: 600 } }, `${hit.name} (${hit.kind})`), ` — ${hit.snippet}`))))
            : null,
          h('p', { style: S.hint }, 'Nạp văn bản xác nhận của trường/công ty (lưu vào official/school/, tự index):'),
          h('div', { style: { display: 'flex', gap: 8 } },
            h('input', { style: { ...S.input, flex: 1 }, value: docName, placeholder: 'Xac nhan cua truong 2025', onChange: e => setDocName(e.target.value) }),
          ),
          h('textarea', { style: { ...S.textarea, minHeight: 70 }, value: docText, placeholder: 'Dán nguyên văn xác nhận...', onChange: e => setDocText(e.target.value) }),
          h('div', null, h('button', { style: S.btn, disabled: busy || docName.trim().length === 0 || docText.trim().length < 10, onClick: addDoc }, 'Nạp tài liệu nội bộ')),
        ),

        h('div', { style: S.card },
          h('p', { style: S.title }, 'Bộ công cụ Redteam (tuỳ chọn)'),
          h('p', { style: S.hint }, 'Chỉ khi tích ở đây thì tool tương ứng mới xuất hiện trong phiên. Bỏ tích là rút ngay, không cần khởi động lại.'),
          h('label', { style: S.row },
            h('span', { style: S.rowLabel }, h('span', null, 'Bật bộ công cụ Redteam'), h('span', { style: S.hint }, '9 tool: rt_scope, rt_wordlist, rt_js, rt_triage, rt_payload, rt_compare, rt_hash, rt_notes, rt_report.')),
            h('input', { type: 'checkbox', style: S.check, checked: Boolean(config.rtEnabled), onChange: e => onChange('rtEnabled', e.target.checked) }),
          ),
          h('label', { style: S.row },
            h('span', { style: S.rowLabel }, h('span', null, 'Phạm vi (scope)'), h('span', { style: S.hint }, 'Domain, IP, CIDR hoặc *.domain — cách nhau dấu cách. Bỏ trống thì rt_scope chặn mọi lệnh.')),
            h('input', { style: { ...S.input, width: 260 }, value: config.rtScope ?? '', placeholder: 'lab.example.com 10.10.0.0/24', onChange: e => onChange('rtScope', e.target.value) }),
          ),
          [
            ['rtScopeGuard', 'rt_scope — kiểm phạm vi'],
            ['rtRecon', 'rt_wordlist · rt_js · rt_triage'],
            ['rtWeb', 'rt_payload · rt_compare'],
            ['rtCreds', 'rt_hash'],
            ['rtReport', 'rt_notes · rt_report'],
          ].map(([key, label]) => h('label', { key, style: S.row },
            h('span', { style: S.rowLabel }, label),
            h('input', { type: 'checkbox', style: S.check, checked: config[key] !== false, onChange: e => onChange(key, e.target.checked) }),
          )),
          h('p', { style: S.hint }, 'Biên bản engagement (sống ngoài phiên, dùng để dựng báo cáo):'),
          h('textarea', { style: { ...S.textarea, minHeight: 64 }, value: rtNote, placeholder: '- 10:12 nmap -sV 10.0.0.5 → 22 open OpenSSH 8.2', onChange: e => setRtNote(e.target.value) }),
          h('div', { style: { display: 'flex', gap: 8, alignItems: 'center' } },
            h('button', { style: S.btnGhost, disabled: busy || rtNote.trim().length === 0, onClick: addNote }, 'Ghi biên bản'),
            h('button', { style: S.btnGhost, disabled: busy, onClick: loadRt }, 'Đọc lại'),
            rtInfo ? h('span', { style: S.pill }, `${rtInfo.notes?.entries ?? 0} mục · ${rtInfo.notes?.chars ?? 0} ký tự`) : null,
          ),
          rtInfo?.notes?.tail ? h('pre', { style: S.mono }, rtInfo.notes.tail) : null,
        ),

        h('div', { style: S.card },
          h('p', { style: S.title }, 'Hội đồng đa mô hình (tuỳ chọn)'),
          h('p', { style: S.hint }, 'Gọi song song nhiều nhà cung cấp AI với cùng system prompt, chấm bằng bộ đo cục bộ + phản biện chéo, giữ bản điểm cao nhất rồi hoàn thiện và kiểm lại. Chỉ dùng khi tích.'),
          h('label', { style: S.row },
            h('span', { style: S.rowLabel }, h('span', null, 'Bật hội đồng'), h('span', { style: S.hint }, '3 tool: katz_council, katz_providers, katz_ask.')),
            h('input', { type: 'checkbox', style: S.check, checked: Boolean(config.councilEnabled), onChange: e => onChange('councilEnabled', e.target.checked) }),
          ),
          h('p', { style: S.hint }, 'Mỗi dòng một provider: name|baseUrl|model|apiKey[|anthropic]. Base URL OpenAI-compatible, ví dụ https://api.deepseek.com.'),
          h('textarea', { style: { ...S.textarea, minHeight: 96 }, value: providerText, placeholder: 'deepseek|https://api.deepseek.com|deepseek-chat|sk-...\nlocal|http://127.0.0.1:11434/v1|qwen2.5:14b|ollama-pick-any', onChange: e => setProviderText(e.target.value) }),
          h('div', { style: { display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' } },
            h('label', { style: S.row }, h('span', { style: S.hint }, 'Số bản song song'), h('input', { type: 'number', style: { ...S.input, width: 70 }, value: config.councilCandidates ?? 4, onChange: e => onChange('councilCandidates', Number(e.target.value)) })),
            h('label', { style: S.row }, h('span', { style: S.hint }, 'Timeout (ms)'), h('input', { type: 'number', style: { ...S.input, width: 100 }, value: config.councilTimeoutMs ?? 60000, onChange: e => onChange('councilTimeoutMs', Number(e.target.value)) })),
            h('label', { style: S.row }, h('span', { style: S.hint }, 'Phản biện chéo'), h('input', { type: 'checkbox', style: S.check, checked: config.councilCriticize !== false, onChange: e => onChange('councilCriticize', e.target.checked) })),
            h('label', { style: S.row }, h('span', { style: S.hint }, 'Hoàn thiện'), h('input', { type: 'checkbox', style: S.check, checked: config.councilRefine !== false, onChange: e => onChange('councilRefine', e.target.checked) })),
          ),
          h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
            h('button', { style: S.btnGhost, disabled: busy, onClick: testProviders }, 'Kiểm tra kết nối'),
            providerTest ? h('span', { style: S.pill }, `${providerTest.alive}/${providerTest.count} sống`) : null,
          ),
          providerTest?.results?.length > 0
            ? h('ul', { style: { margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 2 } },
              providerTest.results.map((r, i) => h('li', { key: i }, h('span', { style: { fontWeight: 600 } }, `${r.name} · ${r.model}`), ` — ${r.ok ? `OK ${r.latencyMs} ms` : r.error}`)))
            : null,
          h('textarea', { style: { ...S.textarea, minHeight: 70 }, value: councilQ, placeholder: 'Câu hỏi để hội đồng trả lời...', onChange: e => setCouncilQ(e.target.value) }),
          h('div', { style: { display: 'flex', gap: 8, alignItems: 'center' } },
            h('button', { style: S.btn, disabled: busy || councilQ.trim().length === 0, onClick: runCouncil }, 'Chạy hội đồng'),
            councilResult?.ok ? h('span', { style: S.pill }, `chọn ${councilResult.best?.provider} · ${councilResult.best?.score} điểm`) : null,
          ),
          councilResult && councilResult.ok === false
            ? h('p', { style: S.hint }, `Không chạy được: ${councilResult.error}${councilResult.hint ? ` — ${councilResult.hint}` : ''}`)
            : null,
          councilResult?.ok
            ? h('div', { style: { display: 'flex', flexDirection: 'column', gap: 8 } },
              h('ul', { style: { margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 2 } },
                councilResult.candidates.map((c, i) => h('li', { key: i }, h('span', { style: { fontWeight: 600 } }, `${c.provider}${c.ok === false ? ' (lỗi)' : ''}`), c.ok === false ? ` — ${c.error}` : ` · ${c.score} điểm · văn phong ${c.human} · số liệu ${c.claims} · ${c.latencyMs} ms${c.critique?.score10 !== undefined ? ` · phản biện ${c.critique.score10}/10` : ''}`))),
              h('pre', { style: S.mono }, councilResult.best?.text ?? ''),
            )
            : null,
        ),

        h('div', { style: S.card },
          h('p', { style: S.title }, 'Bộ công cụ ngành + kỹ năng đọc'),
          h('p', { style: S.hint }, '16 nhóm ngành · 50 nghề: phần mềm, phương pháp, công thức, checklist, mẫu bàn giao, cách đọc tài liệu. Tra theo tên nghề.'),
          h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
            h('input', { style: { ...S.input, width: 220 }, value: kitIndustry, placeholder: 'luật sư / kế toán / điều dưỡng…', onChange: e => setKitIndustry(e.target.value) }),
            h('button', { style: S.btnGhost, disabled: busy || kitIndustry.trim().length === 0, onClick: lookupKit }, 'Tra bộ công cụ'),
          ),
          kitResult && kitResult.found === false ? h('p', { style: S.hint }, `Không khớp ngành nào. Các nhóm có sẵn: ${(kitResult.families ?? []).join(', ')}`) : null,
          kitResult?.profession
            ? h('div', { style: { display: 'flex', flexDirection: 'column', gap: 6 } },
              h('p', { style: S.hint }, `${kitResult.profession} · ${kitResult.familyLabel} · chuẩn: ${kitResult.standard}`),
              h('p', { style: S.mono }, `Phần mềm: ${kitResult.software.join(' · ')}`),
              h('p', { style: S.mono }, `Công cụ nghề: ${kitResult.specificTools.join(' · ')}`),
              h('p', { style: S.mono }, `Phương pháp: ${kitResult.methods.join(' · ')}`),
              h('p', { style: S.mono }, `Công thức: ${kitResult.formulas.map(f => f.name).join(' · ')}`),
              h('p', { style: S.mono }, `Kiểm: ${kitResult.checklist.join(' | ')}`),
              h('p', { style: S.mono }, `Đọc: ${kitResult.reading.join(' | ')}`),
            )
            : null,
          h('p', { style: S.hint }, 'Đọc tài liệu (hợp đồng, quy định, xác nhận của trường): bóc nghĩa vụ, mốc hạn, căn cứ, rủi ro, việc cần làm.'),
          h('textarea', { style: { ...S.textarea, minHeight: 72 }, value: readText, placeholder: 'Dán văn bản cần đọc...', onChange: e => setReadText(e.target.value) }),
          h('div', { style: { display: 'flex', gap: 8, alignItems: 'center' } },
            h('button', { style: S.btnGhost, disabled: busy || readText.trim().length === 0, onClick: readDoc }, 'Đọc tài liệu'),
            readResult ? h('span', { style: S.pill }, `${readResult.groups?.obligations?.length ?? 0} nghĩa vụ · ${readResult.groups?.deadlines?.length ?? 0} mốc hạn · ${readResult.todos?.length ?? 0} việc`) : null,
          ),
          readResult?.gaps?.length > 0
            ? h('ul', { style: { margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 2 } },
              readResult.gaps.map((gap, i) => h('li', { key: i }, gap)))
            : null,
          h('p', { style: S.hint }, 'Năng lực phần mềm + quy trình đọc kết quả (X-quang, CT, ECG, xét nghiệm, bản vẽ, timeline, log, báo cáo…):'),
          h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
            h('input', { style: { ...S.input, width: 200 }, value: softwareQuery, placeholder: 'PACS / Excel / ETABS', onChange: e => setSoftwareQuery(e.target.value) }),
            h('button', { style: S.btnGhost, disabled: busy || softwareQuery.trim().length === 0, onClick: lookupSoftware }, 'Thẻ phần mềm'),
            h('input', { style: { ...S.input, width: 200 }, value: readoutQuery, placeholder: 'X-quang phổi / ecg / log', onChange: e => setReadoutQuery(e.target.value) }),
            h('button', { style: S.btnGhost, disabled: busy || readoutQuery.trim().length === 0, onClick: lookupReadout }, 'Quy trình đọc'),
          ),
          softwareResult?.software
            ? h('div', { style: { display: 'flex', flexDirection: 'column', gap: 4 } },
              h('p', { style: S.hint }, `${softwareResult.software.name} · ${softwareResult.domainLabel ?? ''}`),
              h('p', { style: S.mono }, `Đọc trên màn hình: ${softwareResult.software.mustRead.join(' | ')}`),
              h('p', { style: S.mono }, `Đơn vị: ${softwareResult.software.units}`),
              h('p', { style: S.mono }, `Lỗi thường gặp: ${softwareResult.software.mistakes.join(' | ')}`),
            )
            : null,
          readoutResult?.sequence
            ? h('div', { style: { display: 'flex', flexDirection: 'column', gap: 4 } },
              h('p', { style: S.hint }, `${readoutResult.label ?? readoutResult.id} · ${readoutResult.sequence.length} bước`),
              h('ol', { style: { margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 2 } },
                readoutResult.sequence.map((step, i) => h('li', { key: i }, step))),
              h('p', { style: S.mono }, `Cờ đỏ: ${(readoutResult.redFlags ?? []).join(' | ')}`),
            )
            : null,
        ),

        h('div', { style: S.card },
          h('div', { style: { display: 'flex', gap: 8 } },
            h('button', { style: S.btn, disabled: busy, onClick: save }, 'Lưu cấu hình'),
          ),
        ),

        h('div', { style: S.footer },
          h('span', null, `Tác giả: ${config.author ?? 'Love-or-tire'}${config.authorAlias ? ` (${config.authorAlias})` : ''}`),
          h('span', null, '·'),
          h('a', { style: S.link, href: config.github, target: '_blank', rel: 'noreferrer noopener' }, config.github ?? 'https://github.com/Love-or-tire'),
          h('span', null, '·'),
          h('span', { style: S.hint }, `katz-mcp v${version || '1.0.0'}`),
        ),
      )
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: 'katz',
          order: 30,
          label: () => 'Katz',
        }, KatzSection))
      },
    }
  },
})
