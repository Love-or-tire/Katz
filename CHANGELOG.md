## 3.13.0
- Profile `marketplace` (24 tool chỉ đọc, khóa cứng) và bản dựng gọn `scripts/build-marketplace.mjs`; gói ChatGPT `dist/chatgpt-plugin.zip`.
- 12 tool mới: competence, glossary, outline, cite, stats, table, timeline, checklist, prompt_lint, pipeline, route, arbiter.
- Điều phối chặng (orchestrator), sổ lỗi ARB-1.0, công tắc nhóm tool với khóa redteam theo môi trường.
- Máy chủ HTTP: giới hạn tần suất, CORS tắt mặc định, thân yêu cầu ≤ 1 MiB, endpoint xác minh miền OpenAI, /privacy /terms /support.
- Lỗi cấp tool nay trả `isError: true`.
- Quy tắc chống đạo văn: trích dẫn/ghi nguồn thay vì viết lại để né kiểm tra.
- PRIVACY/TERMS/SUPPORT viết lại; sửa URL repo; một nguồn số phiên bản.

# CHANGELOG

## 2.4.1 — bộ cài có giao diện + cài bằng link

- installer/Katz-Setup.ps1 + Katz-Setup.cmd: cửa sổ WinForms liệt kê app phát hiện được kèm trạng thái, tích chọn rồi Cài/Gỡ/Xuất bộ luật; có -Headless, -Action, -Targets cho CI.
- in/katz.js doctor --json để GUI/script đọc trạng thái bằng máy.
- package.json: thêm Katz.install (git + tarball) và Katz.compatibility như plugin mẫu → cài bằng link 
pm i github:Love-or-tire/Katz hoặc 
px -y github:Love-or-tire/Katz katz install.
- Một nguồn version duy nhất: lib/version.js đọc package.json (trước đó index.js/mcp.js/bin lệch nhau 1.4.0 / 2.2.0).
- README: mục 2 cài bằng giao diện, mục 3 cài bằng link, mục 5 cài lại từ GitHub.

## 2.4.0 — mở rộng tri thức đa ngành + danh mục trong README

- `knowledge/competence.json`: **21 lĩnh vực · 64 phần mềm · 39 quy trình đọc · 238 bước đọc**. Thêm 11 lĩnh vực: sản xuất/nhà máy (MES, SCADA/HMI, CNC/CAM, CMM+SPC), năng lượng/môi trường (ETAP, PVsyst, quan trắc + AERMOD), vận tải/logistics (TMS, WMS, telematics), khách sạn/F&B (PMS, POS, HACCP), giáo dục/vận hành (LMS, SIS, authoring+thi), tài chính/ngân hàng (core banking, AML, Bloomberg/Refinitiv), nhân sự/tiền lương (HRIS, BHXH điện tử, ATS), phát sóng/sự kiện (OBS/vMix/ATEM, Pro Tools, FFmpeg), hành nghề luật (quản lý hồ sơ, tra án lệ, ký số+OCR), dịch vụ công (VNeID, văn bản điều hành, GIS địa chính), phòng lab/chất lượng (LIMS, SPC/Minitab, ISO 17025).
- 18 quy trình đọc mới: báo cáo QC, ladder PLC, alarm SCADA, hoá đơn điện, quan trắc môi trường, tồn kho, route sheet, log HACCP, báo cáo PMS, LMS, ma trận đề, cảnh báo AML, kiểm bảng lương, phễu tuyển dụng, chuỗi tín hiệu phát sóng, log phát sóng, hồ sơ vụ việc, hồ sơ địa chính.
- **README có khối "Danh mục tri thức đi kèm"** sinh tự động bằng `test/gen-inventory.mjs` (giữa `<!-- INVENTORY:START/END -->`): thống kê số lượng + bảng nghề theo nhóm + bảng phần mềm theo lĩnh vực + bảng 39 quy trình đọc (bước, cờ đỏ) + danh sách 23 cổng thông tin. Sửa JSON rồi chạy lại là README tự cập nhật, không lệch số.
- `npm test` chạy thêm `gen-inventory` trước `competence`; prompt `katz:method` sinh lại (12.551 ký tự, ~5.705 token ước tính).

## 2.3.0 — năng lực phần mềm chuyên ngành + quy trình đọc kết quả

- `knowledge/competence.json`: **10 lĩnh vực · 30 phần mềm · 21 quy trình đọc**. Mỗi phần mềm có: dùng để làm gì, **phải đọc gì trên màn hình** (bảng/cửa sổ/thông số), đơn vị, lỗi thường gặp, cách yêu cầu AI hỗ trợ. Phủ: PACS/HIS/LIS, Figma/Photoshop/Illustrator, Premiere/DaVinci/Audition, AutoCAD/Revit/ETABS/SolidWorks/TIA Portal/Altium, Excel/Power BI/SPSS/R/Jupyter/SQL, MISA/SAP/Odoo, ArcGIS/QGIS/toàn đạc, Burp/Wireshark/nmap/Ghidra/Frida, hệ thống văn bản/ký số, Zotero/OSF.
- 21 **readout** (quy trình đọc chuẩn, tổng 130 bước): X-quang ngực, X-quang xương, CT, MRI, siêu âm, ECG, bảng xét nghiệm, bản vẽ kỹ thuật, mô hình bảng tính, timeline video, log hệ thống, cặp request/response, báo cáo tài chính, bài báo khoa học, file in, ảnh, trộn âm, sơ đồ nguyên lý/PCB, dashboard, lớp bản đồ, văn bản hành chính — mỗi cái có tiền đề → trình tự → mục phải báo cáo → **cờ đỏ** → cảnh báo.
- Tool mới: `katz_software` (thẻ năng lực phần mềm), `katz_readout` (quy trình đọc), `katz_competence` (ghép nghề + phần mềm/kết quả). MCP server phơi thêm 2 tool → **19 tool** cho mọi AI desktop.
- Prompt `katz:method` thêm mục "NĂNG LỰC PHẦN MỀM CHUYÊN NGÀNH" (10 dòng) + quy tắc: nói rõ đang đọc theo quy trình nào, số phải kèm đơn vị, tách "thấy trên dữ liệu" khỏi "cần đo thêm".
- UI: thêm ô tra thẻ phần mềm và ô tra quy trình đọc (hiện trình tự từng bước + cờ đỏ).
- `bin/katz.js`: tự chọn node hệ thống (bền hơn runtime của harness) khi ghi cấu hình client; thêm `--force` để tạo cấu hình cho app chưa cài.
- Test mới `competence.mjs`: phủ domain, kiểm từng trường bắt buộc, tra theo tên/việc/domain, tra readout bằng tiếng Việt có dấu và không dấu, ghép nghề + kết quả.

## 2.2.0 — cài được cho mọi AI desktop

- **MCP server `mcp.js`** (stdio JSON-RPC 2.0): phơi 17 tool dùng chung logic với plugin (`katz_canvas/toolkit/apply/read/audit/deai/claims/plagiarism/escalate/brief/source/learn/recall/council/export/status/rt`), đọc cùng thư mục dữ liệu `~/.Katz/katz/` + `~/Downloads/AI/`. Không phụ thuộc DeepSeek Harness.
- **Bộ cài `lib/install.js` + CLI `bin/katz.js`**: `doctor` / `install` / `uninstall` / `prompt` / `serve` / `targets`, hỗ trợ `--targets`, `--dry-run`. 10 đích: Claude Desktop, Cursor, Windsurf, VS Code (`servers` + `type: stdio`), Cline, Zed (`context_servers`), Continue, ChatGPT Desktop, Gemini Desktop, LM Studio/Ollama (provider hint).
- An toàn khi ghi: chỉ thêm khoá `katz`, giữ nguyên mọi khoá/server khác, backup `*.katz-backup-<ts>` trước mỗi lần ghi, idempotent (chạy lại chỉ cập nhật khi đường dẫn đổi), `--dry-run` không ghi gì.
- `docs/INSTALL-DESKTOP.md`: bảng client → file cấu hình → khoá, cách cài tay bằng JSON, cách kiểm (`katz_status` phải trả `host: "mcp-stdio"`), lưu ý dùng chung dữ liệu giữa các client.
- Test mới `mcp-install.mjs`: spawn server thật (initialize → tools/list → tools/call 3 tool → lỗi -32602), cài trên HOME giả cho Claude/Cursor, kiểm không đè server khác, backup, idempotent, uninstall, client chỉ-nhận-chỉ-dẫn.

## 2.1.0 — bộ công cụ cho mọi ngành + kỹ năng đọc

- `knowledge/toolkits.json`: **16/16 nhóm ngành, 50/50 nghề** — mỗi family có phần mềm/hệ thống, phương pháp, **47 công thức có ký hiệu và đơn vị** (NPV, IRR, điểm hoà vốn, DSCR, CAC/ROAS/LTV, BMI, eGFR, liều mg/kg, cường độ bê tông, độ võng, WCAG, cỡ mẫu, Cohen's d, ROP/EOQ, RevPAR, food cost, phanh…), **80 mục checklist**, mẫu bàn giao và cách đọc tài liệu đặc thù; mỗi nghề thêm 2–3 công cụ riêng.
- Tool mới: `katz_toolkit` (tra bộ công cụ), `katz_apply` (ghép khung + bộ công cụ thành kế hoạch bước-theo-bước, có thứ tự đúng ngành, công thức, checklist, độ đo, bẫy), `katz_read` (kỹ năng đọc: bên liên quan, nghĩa vụ, mốc thời hạn, căn cứ, rủi ro, tiền, số liệu, việc cần làm, chỗ còn thiếu — đọc được cả tài liệu đã lưu trong kho qua `sourceId`).
- Prompt `katz:method` thêm mục "BỘ CÔNG CỤ THEO NGÀNH" (16 dòng, mỗi dòng có số lượng) + chỉ dẫn dùng 3 tool mới.
- Route thêm `toolkit`, `apply`, `read`; UI thêm thẻ "Bộ công cụ ngành + kỹ năng đọc" (tra nghề, xem phần mềm/công cụ/công thức/checklist/cách đọc, hộp đọc tài liệu hiện số nghĩa vụ/mốc hạn/việc và cảnh báo thiếu).
- Sửa lỗi cache: digest kho tài liệu không còn "dính" khi index được ghi trong cùng một mili giây (dùng thêm bộ đếm revision) — test chạy lặp không còn chập chờn.
- Test mới `toolkit.mjs`: phủ đủ 16 family + 50 nghề, mọi công thức phải có toán tử, đọc văn bản thật, đọc từ kho, báo thiếu khi văn bản không có cấu trúc.

## 2.0.0 — đổi tên thành Katz, dùng cho mọi AI

- Đổi nhận diện: gói `katz-mcp`, plugin id `katz`, route `/Katz-plugin/katz/api`, prompt section `katz:*`, tool `katz_*`, command `/katz-status`, thư mục dữ liệu `~/.Katz/katz/`. Cấu hình cũ ở `~/.Katz/little-sauce/` tự di trú một lần.
- **Không phụ thuộc hãng**: thêm `personaName` (đổi tên nhân vật), `language` (vi/en/zh/ja) ảnh hưởng thẳng câu trả lời, ghi rõ trong luật là bộ luật chạy giống nhau trên mọi model.
- `katz.prompt.md` (sinh tự động từ prompt đang chạy, `test/gen-prompt.mjs`) + `docs/katz.prompt.compact.md` cho context hẹp — dùng ngoài harness.
- Tool `katz_export`: 4 định dạng (đầy đủ / bọc `<katz_rules>` cho Claude / ChatGPT custom instructions / bản nén) + ước lượng token + hướng dẫn dán cho ChatGPT, Claude, Gemini, model local, API; ghi file vào `<Katz home>/katz/export/`.
- Bỏ BOM khỏi mọi file để JSON/prompt đọc được trên mọi môi trường.

## 1.4.0

Hội đồng đa mô hình **tuỳ chọn** (mặc định tắt):

- `lib/providers.js`: gọi nhà cung cấp theo giao thức OpenAI-compatible (và Anthropic Messages) chỉ bằng `fetch` + timeout; chuẩn hoá base URL (`/v1`), che khoá (`sk-***90`), `ping` để kiểm tra khoá/model còn sống.
- `lib/council.js`: 3 vòng — (1) gọi **song song** N provider với cùng system prompt, nhiệt độ lệch; (2) chấm bằng bộ đo cục bộ (văn phong 30%, có sản phẩm 15%, số liệu có nhãn 15%, khử trùng lặp 15%, độ dài 10%) + **phản biện chéo** 0-10 của model khác (15%); (3) **hoàn thiện** bản cao điểm nhất rồi chấm lại — bản hoàn thiện tệ hơn thì bị loại (chống hồi quy).
- Tool: `katz_council` (chạy hội đồng), `katz_providers` (list/test/score), `katz_ask` (hỏi nhanh một provider). Cổng `when` theo `councilEnabled`.
- Cấu hình mới: `councilEnabled`, `providers` (mảng `{name, baseUrl, model, apiKey, type}`), `councilCandidates`, `councilTimeoutMs`, `councilCriticize`, `councilRefine`.
- Route thêm `councilInfo`, `providerTest`, `councilAsk`; UI thêm thẻ "Hội đồng đa mô hình" (bật/tắt, danh sách provider dạng `name|baseUrl|model|key`, kiểm tra kết nối, ô câu hỏi, bảng điểm từng bản + bản thắng, đoạn mã và văn bản tốt nhất).
- Prompt: khi bật hội đồng, `katz:quality` nhắc chạy `katz_council` cho câu hỏi quan trọng.
- Test `council.mjs`: server OpenAI-compatible giả 3 mức chất lượng → chọn đúng bản tốt (92.5 điểm), 3 lượt phản biện, hoàn thiện được áp dụng, provider chết không làm hỏng hội đồng, thiếu provider trả lỗi cấu hình.

## 1.3.0

Bộ công cụ Redteam **tuỳ chọn** (mặc định tắt, tích trong cài đặt mới dùng):

- 9 tool có cổng `when` (đánh giá mỗi bước, bật/tắt tức thì): `rt_scope`, `rt_wordlist`, `rt_js`, `rt_triage`, `rt_payload`, `rt_compare`, `rt_hash`, `rt_notes`, `rt_report`.
- `lib/redteam.js` thuần, không network: scope domain/IP/CIDR/wildcard; wordlist 3 kiểu; bóc endpoint/JWT/khoá từ JS; triage nuclei/nmap/ffuf/httpx; 6 họ biến thể payload; so response sau khi bỏ yếu tố biến động; nhận dạng hash + mode hashcat; biên bản append-only + dựng mục báo cáo có kiểm trường bắt buộc.
- Prompt section `katz:redteam` (6040) chỉ có nội dung khi bật: kỷ luật 5 điểm (scope trước, ghi biên bản, không suy diễn kết quả, report đủ trường, một biến thể payload mỗi lần).
- Cấu hình mới: `rtEnabled`, `rtScope`, `rtScopeGuard`, `rtRecon`, `rtWeb`, `rtCreds`, `rtReport`.
- Route thêm `rtInfo`, `rtNotes`; trang cài đặt thêm thẻ "Bộ công cụ Redteam" (master + 5 module + ô scope + ghi/đọc biên bản).
- Test `host.mjs`: 21 tool, kiểm cổng đóng/mở, chạy thật cả 9 tool.

## 1.2.0

Kho tài liệu chính thống lưu cục bộ:

- `knowledge/official-sources.json`: 23 cổng thông tin (pháp luật, tiêu chuẩn, giáo dục/văn bằng, y tế/dược, tài chính/thuế/hải quan, thống kê, lao động, xây dựng, công thương, nông nghiệp, môi trường, đầu tư, đăng ký doanh nghiệp, khoa học) kèm `cadenceHours` + `trust`.
- `lib/official.js`: lấy trang vào theo nhịp (mặc định 6h), bóc HTML → text, lưu `<id>.txt` + `index.json` (sha256, thời điểm, trạng thái, trích đoạn), index tài liệu nội bộ `official/school/`, digest cho prompt có cache theo mtime, tìm kiếm trong bản đã lấy.
- Tool `katz_source` (list/search/refresh/add) + prompt section `katz:sources` → phiên mới đọc thẳng từ đĩa, không phụ thuộc phiên cũ.
- Route thêm `sources`, `sourceSearch`, `sourceRefresh`, `sourceAdd`; UI thêm thẻ kho tài liệu (thống kê, danh sách, cập nhật ngay, tìm, nạp văn bản trường/công ty).
- Test `official.mjs`: HTTP server cục bộ, kiểm lấy về/lỗi 503/bóc script/nhịp/digest/tìm/tài liệu nội bộ/danh mục.

## 1.1.0

Thêm 4 tool và 3 nút trong trang cài đặt:

- `katz_deai` — sửa văn AI ở mức cơ học, không gọi model: xoá câu meta/từ chối/hy vọng, thay cụm sáo rỗng theo bảng `rewrites`, hạ gạch dài; code block được giữ nguyên; nếu bản sửa tệ hơn thì trả lại bản gốc.
- `katz_claims` — kiểm bịa số liệu: bóc số ngoài code block, báo câu chưa có nhãn `[ĐO]` / `[NGUỒN: tên+năm]` / `[GIẢ ĐỊNH]`; câu vừa có số vừa viện dẫn nguồn mơ hồ bị đánh `fabricated-risk`; cờ `label: true` tự chèn `[GIẢ ĐỊNH]`.
- `katz_brief` — nén văn bản dài thành dàn ý giữ câu có thuật ngữ + vị trí, trả tỉ lệ nén và số ký tự tiết kiệm (tiết kiệm token khi đọc lại ngữ cảnh).
- `katz_sync` — đẩy hàng đợi học lên đám mây và **kéo** tri thức mới về `rules-learned.jsonl` (dedupe theo hash); `recall` và prompt section `katz:quality` giờ đọc cả tri thức kéo về.
- Route `/Katz-plugin/katz/api` thêm action `deai`, `claims`, `sync`.
- Trang cài đặt: nút "Sửa văn AI", "Kiểm số liệu", "Đồng bộ (push + pull)"; thống kê thêm `learnedFromCloud`.
- Prompt: thêm mục "KIỂM SỐ LIỆU VÀ TIẾT KIỆM TOKEN", yêu cầu chạy `katz_deai` trước vòng leo thang 1.
- `knowledge/ai-tells.vi.json`: thêm bảng `rewrites` (12 luật thay thế).
- Test: `host.mjs` phủ 11 tool; `smoke.mjs` giữ nguyên.

## 1.0.0

Bản đầu: 3 prompt section, 7 tool, route cài đặt, command `/katz-status`, canvas 17 family / 50 nghề, bộ dò văn AI, chống đạo văn 5-gram, leo thang 3 hạng, sổ học cục bộ/đám mây, icon 512×512.
