# CHANGELOG

## 2.1.0 — bộ công cụ cho mọi ngành + kỹ năng đọc

- `knowledge/toolkits.json`: **16/16 nhóm ngành, 50/50 nghề** — mỗi family có phần mềm/hệ thống, phương pháp, **47 công thức có ký hiệu và đơn vị** (NPV, IRR, điểm hoà vốn, DSCR, CAC/ROAS/LTV, BMI, eGFR, liều mg/kg, cường độ bê tông, độ võng, WCAG, cỡ mẫu, Cohen's d, ROP/EOQ, RevPAR, food cost, phanh…), **80 mục checklist**, mẫu bàn giao và cách đọc tài liệu đặc thù; mỗi nghề thêm 2–3 công cụ riêng.
- Tool mới: `katz_toolkit` (tra bộ công cụ), `katz_apply` (ghép khung + bộ công cụ thành kế hoạch bước-theo-bước, có thứ tự đúng ngành, công thức, checklist, độ đo, bẫy), `katz_read` (kỹ năng đọc: bên liên quan, nghĩa vụ, mốc thời hạn, căn cứ, rủi ro, tiền, số liệu, việc cần làm, chỗ còn thiếu — đọc được cả tài liệu đã lưu trong kho qua `sourceId`).
- Prompt `katz:method` thêm mục "BỘ CÔNG CỤ THEO NGÀNH" (16 dòng, mỗi dòng có số lượng) + chỉ dẫn dùng 3 tool mới.
- Route thêm `toolkit`, `apply`, `read`; UI thêm thẻ "Bộ công cụ ngành + kỹ năng đọc" (tra nghề, xem phần mềm/công cụ/công thức/checklist/cách đọc, hộp đọc tài liệu hiện số nghĩa vụ/mốc hạn/việc và cảnh báo thiếu).
- Sửa lỗi cache: digest kho tài liệu không còn "dính" khi index được ghi trong cùng một mili giây (dùng thêm bộ đếm revision) — test chạy lặp không còn chập chờn.
- Test mới `toolkit.mjs`: phủ đủ 16 family + 50 nghề, mọi công thức phải có toán tử, đọc văn bản thật, đọc từ kho, báo thiếu khi văn bản không có cấu trúc.

## 2.0.0 — đổi tên thành Katz, dùng cho mọi AI

- Đổi nhận diện: gói `dsh-katz`, plugin id `katz`, route `/dsh-plugin/katz/api`, prompt section `katz:*`, tool `katz_*`, command `/katz-status`, thư mục dữ liệu `~/.dsh/katz/`. Cấu hình cũ ở `~/.dsh/little-sauce/` tự di trú một lần.
- **Không phụ thuộc hãng**: thêm `personaName` (đổi tên nhân vật), `language` (vi/en/zh/ja) ảnh hưởng thẳng câu trả lời, ghi rõ trong luật là bộ luật chạy giống nhau trên mọi model.
- `katz.prompt.md` (sinh tự động từ prompt đang chạy, `test/gen-prompt.mjs`) + `docs/katz.prompt.compact.md` cho context hẹp — dùng ngoài harness.
- Tool `katz_export`: 4 định dạng (đầy đủ / bọc `<katz_rules>` cho Claude / ChatGPT custom instructions / bản nén) + ước lượng token + hướng dẫn dán cho ChatGPT, Claude, Gemini, model local, API; ghi file vào `<dsh home>/katz/export/`.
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
- Route `/dsh-plugin/katz/api` thêm action `deai`, `claims`, `sync`.
- Trang cài đặt: nút "Sửa văn AI", "Kiểm số liệu", "Đồng bộ (push + pull)"; thống kê thêm `learnedFromCloud`.
- Prompt: thêm mục "KIỂM SỐ LIỆU VÀ TIẾT KIỆM TOKEN", yêu cầu chạy `katz_deai` trước vòng leo thang 1.
- `knowledge/ai-tells.vi.json`: thêm bảng `rewrites` (12 luật thay thế).
- Test: `host.mjs` phủ 11 tool; `smoke.mjs` giữ nguyên.

## 1.0.0

Bản đầu: 3 prompt section, 7 tool, route cài đặt, command `/katz-status`, canvas 17 family / 50 nghề, bộ dò văn AI, chống đạo văn 5-gram, leo thang 3 hạng, sổ học cục bộ/đám mây, icon 512×512.
