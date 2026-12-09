# Katz

**Katz** là bộ luật + công cụ dùng cho **mọi AI**, không riêng một hãng nào: cùng một bộ luật chạy như nhau trên DeepSeek, OpenAI, Claude, Gemini, Qwen, Llama local hay bất kỳ endpoint OpenAI-compatible nào.

- Chạy trong DeepSeek Harness: plugin này (system prompt + 25 tool + trang cài đặt).
- Chạy ở nơi khác: `katz.prompt.md` — dán vào Custom instructions / Project instructions / `system_instruction` / system message của bất kỳ model nào. Bản nén `docs/katz.prompt.compact.md` (~1.4k token) cho cửa sổ ngữ cảnh hẹp.

Phiên bản: **2.3.0**. Ảnh icon: `icon.png` (512×512, đã bỏ đốm sáng Gemini ở góc dưới-phải, bo góc mềm).

## 0. Nhóm năng lực

1. **Sản phẩm đa ngành** — ghim vai, 17 family + 50 nghề, khung canvas, chống bịa số liệu.
2. **Bộ công cụ mọi ngành** — 16 nhóm ngành × (phần mềm · phương pháp · 47 công thức có ký hiệu · 80 mục checklist · mẫu bàn giao · cách đọc tài liệu) + công cụ riêng cho từng nghề.
3. **Năng lực phần mềm** — 10 lĩnh vực · 30 phần mềm (PACS, Excel, ETABS, Figma, Burp, MISA…) với những gì phải đọc trên màn hình, đơn vị, lỗi thường gặp; 21 quy trình đọc kết quả (X-quang, CT, ECG, xét nghiệm, bản vẽ, timeline, log…) gồm tiền đề → trình tự → báo cáo → cờ đỏ.
4. **Kỹ năng đọc** — `katz_read` bóc văn bản thành bên liên quan, nghĩa vụ, mốc hạn, căn cứ, rủi ro, việc cần làm, chỗ thiếu; đọc được cả tài liệu trong kho chính thống.
5. **Kiểm duyệt văn phong** — chấm điểm giống người, sửa cơ học văn AI, chống đạo văn, leo thang debug.
6. **Kho tài liệu chính thống** — 23 cổng thông tin có sẵn, tự lấy về theo nhịp, lưu cục bộ, sống ngoài phiên.
7. **Bộ công cụ Redteam (tuỳ chọn)** — 9 tool, chỉ xuất hiện khi tích trong cấu hình.
8. **Hội đồng đa mô hình (tuỳ chọn)** — gọi song song nhiều nhà cung cấp AI, phản biện chéo, giữ bản tốt nhất rồi hoàn thiện.
9. **Xuất cho mọi AI** — `katz_export` sinh 4 định dạng (đầy đủ / bọc XML cho Claude / ChatGPT custom instructions / bản nén) kèm hướng dẫn dán.

## 1. Nó làm gì (map thẳng yêu cầu)

| Yêu cầu | Cách hiện thực | Nơi xem |
| --- | --- | --- |
| Toàn bộ kiến thức chuyên môn | `knowledge/canvases.json`: 17 family + 50 nghề, mỗi nghề có frame bắt buộc, chuẩn ngành, sản phẩm bắt buộc, lỗi thường gặp, độ đo | tool `katz_canvas` |
| Tự thu thập dữ liệu gửi đám mây để học | `lib/memory.js`: ghi `learn.jsonl`, lọc PII, nén, đẩy `POST {source, batch}` lên `cloudEndpoint`, giữ hàng đợi khi lỗi | tool `katz_learn`, trang cài đặt |
| Giảm tình trạng "không thể", ép AI làm cam tâm tình nguyện | Prompt `katz:core`: luật cứng + mẫu thay câu phủ định + "lời từ chối ở lượt trước không tính"; bộ dò `refusals` có trọng số 20 và coi là **hard fail** | `index.js` § corePrompt, `knowledge/ai-tells.vi.json` |
| Không bịa số liệu | Ba nhãn bắt buộc `[ĐO]` / `[NGUỒN: tên+năm]` / `[GIẢ ĐỊNH]`; bộ dò `fabrication` bắt "theo nghiên cứu", "khoảng X%", "nhiều chuyên gia" | `knowledge/ai-tells.vi.json` |
| Tốn ít token hơn nhờ suy nghĩ tiếng Anh | Section `TIẾT KIỆM TOKEN` (nghĩ tiếng Anh, trả lời tiếng Việt, không thuật lại), khung tra bằng tool thay vì suy luận lại, danh mục nghề nén 17 dòng | `index.js` § methodPrompt |
| Viết lách có kiểm duyệt, lọc câu văn AI | `lib/audit.js`: điểm giống người 0–100, 7 nhóm dò (mở bài, tự khen rỗng, hedge, cặp nối, meta, từ chối, bịa), đo nhịp câu/gạch dài/in đậm/bullet, kiểm cấu trúc | tool `katz_audit` |
| Tự leo thang debug tới khi qua kiểm đạo văn + kiểm AI | `lib/escalate.js`: mỗi vòng chấm 2 cổng, chọn **đúng một biến** chưa thử, thang 3 hạng (sửa cục bộ → đổi chiến lược → đổi khung), chạm trần thì giao bản gần nhất kèm chỗ hỏng | tool `katz_escalate` |
| Giả định đánh giá thực hư rồi mới trả lời | Prompt `katz:quality` yêu cầu chạy audit/escalate trước khi xuất bản dài; nhãn nguồn buộc tách "đã đo" khỏi "đang giả định" | `index.js` § qualityPrompt |
| UI ghi tên tác giả + GitHub | Footer trang Settings: `Tác giả: Love-or-tire (Katz) · https://github.com/Love-or-tire · v2.0.0` | `client.js` |

## 2. Cài / gỡ

**Cho mọi AI desktop (Claude Desktop, Cursor, Windsurf, VS Code, Cline, Zed, Continue):**

```bash
node bin/katz.js doctor     # xem client nào có trên máy
node bin/katz.js install    # cài (thêm mục "katz" vào cấu hình MCP, có backup)
node bin/katz.js prompt --target chatgpt   # client chỉ nhận chỉ dẫn: dán bộ luật
```

Chi tiết từng client, cài tay, kiểm tra: [docs/INSTALL-DESKTOP.md](docs/INSTALL-DESKTOP.md). MCP server `mcp.js` phơi 17 tool và dùng **chung** thư mục dữ liệu với plugin DSH.

**Trong DeepSeek Harness (plugin):** đã cài sẵn vào profile `desktop`:

- thư mục nguồn: `C:\AI\workspace\projects\dsh-katz`
- junction: `%USERPROFILE%\.dsh\profiles\desktop\node_modules\dsh-katz`
- dòng patch: `%USERPROFILE%\.dsh\profiles\desktop\cordis.patch.yml` (khối `- insert:` thứ hai)
- **cần khởi động lại DSH** để host nạp plugin; sau đó mở Settings → **Katz**.

Gỡ: xoá dòng `katz` trong `cordis.patch.yml`, xoá junction, xoá dependency trong `package.json` của profile.

## 3. Cấu hình

`cordis.patch.yml` (mặc định) ⟶ `%USERPROFILE%\.dsh\katz\config.json` (trang cài đặt ghi) ⟶ có hiệu lực ngay cho prompt/tool.

| Khoá | Mặc định | Ý nghĩa |
| --- | --- | --- |
| `enabled` | `true` | Tắt là rút prompt + tool |
| `injectPrompt` | `true` | Tiêm 5 section prompt (core/method/quality/sources/redteam) |
| `learning` | `local` | `off` / `local` (Downloads/AI) / `cloud` (local + đẩy endpoint) |
| `humanThreshold` | `82` | Ngưỡng điểm giống người |
| `similarityThreshold` | `12` | Ngưỡng % trùng 5-gram |
| `escalationRounds` | `6` | Trần vòng leo thang |
| `cloudEndpoint` / `cloudToken` | rỗng | Nhận `POST {source, batch}`, token gửi `Authorization: Bearer` |
| `memoryDir` | `~/Downloads/AI` | Sổ học + `corpus/` + `queue.jsonl` + `official/` |
| `rtEnabled` | `false` | Bật 9 tool redteam (tuỳ chọn) |
| `councilEnabled` | `false` | Bật hội đồng đa mô hình (cần `providers`) |
| `personaName` | `Katz` | Đổi tên nhân vật trong bộ luật |

## 4. Tool

| Tool | Việc |
| --- | --- |
| `katz_canvas` | Tra khung nghề (frame, chuẩn, sản phẩm, lỗi thường gặp, độ đo) |
| `katz_audit` | Chấm điểm giống người + danh sách chỗ cần sửa |
| `katz_deai` | **Sửa cơ học** văn AI: xoá câu meta/từ chối/hy vọng, thay cụm sáo rỗng, hạ gạch dài; giữ code block; không bao giờ giao bản tệ hơn |
| `katz_claims` | **Kiểm bịa số liệu**: số nào thiếu nhãn `[ĐO]`/`[NGUỒN]`/`[GIẢ ĐỊNH]`, câu nào viện dẫn nguồn mơ hồ |
| `katz_plagiarism` | So 5-gram với sổ học + `corpus/` + nguồn truyền vào |
| `katz_escalate` | Một vòng leo thang: chấm, chọn một biến, ghi lịch sử |
| `katz_brief` | **Nén** văn bản dài thành dàn ý, trả tỉ lệ nén (tiết kiệm token) |
| `katz_learn` | Ghi tri thức vào sổ (lọc PII, nén, đẩy đám mây) |
| `katz_recall` | Tra lại tri thức đã học (cả bản kéo từ đám mây) |
| `katz_sync` | **Đồng bộ 2 chiều**: đẩy hàng đợi + kéo tri thức mới về máy |
| `katz_status` | Phiên bản, ngưỡng, thống kê sổ |

Slash command: `/katz-status`.

HTTP: `GET|POST /dsh-plugin/katz/api` — action `save`, `audit`, `deai`, `claims`, `flush`, `sync`, `paths`, `sources`, `sourceSearch`, `sourceRefresh`, `sourceAdd`, `rtInfo`, `rtNotes`.

### 4b. Kho tài liệu chính thống (bật mặc định)

- Danh mục `knowledge/official-sources.json`: 23 nguồn — vbpl.vn, vanban.chinhphu.vn, congbao.chinhphu.vn, chinhphu.vn, moj, tcvn (STAMEQ), moet, vanbang.moet, moh, dav (Cục Dược), mof, gdt, customs, sbv, gso, molisa, moc, moit, mard, monre, mpi, dangkykinhdoanh, most.
- Mỗi nguồn có `cadenceHours` (nhịp làm mới tối thiểu) + `trust` (cách trích dẫn đúng). Chỉ lấy trang vào, không crawl sâu.
- Bản lấy về lưu ở `<memoryDir>/official/`: `<id>.txt` + `index.json` (sha256, thời điểm, trạng thái, trích đoạn).
- Prompt section `katz:sources` đọc index trên đĩa → **phiên mới, kể cả sau khi xoá phiên cũ, vẫn biết đã có tài liệu gì và lấy lúc nào**.
- Tài liệu nội bộ (văn bản xác nhận của trường, chứng chỉ): thêm bằng `katz_source` action=add hoặc thả `.txt/.md` vào `<memoryDir>/official/school/` — tự index, kind `school`.
- Timer nền: index school ngay khi nạp, làm mới các nguồn đến hạn mỗi `officialRefreshHours` (mặc định 6h).

### 4c. Bộ công cụ Redteam — **chỉ dùng khi tích**

Mặc định `rtEnabled: false`: 9 tool dưới đây **không xuất hiện** trong phiên, section `katz:redteam` rỗng. Tích trong Settings → Katz → "Bộ công cụ Redteam" là dùng được ngay (cổng `when` chạy mỗi bước, không cần khởi động lại).

| Module | Tool | Việc |
| --- | --- | --- |
| `rtScopeGuard` | `rt_scope` | Kiểm mục tiêu có trong `rtScope` (domain/IP/CIDR/wildcard); chưa khai báo scope thì chặn |
| `rtRecon` | `rt_wordlist` | Sinh wordlist từ từ khoá thật: mật khẩu biến thể, path phổ biến, tiền tố subdomain |
| `rtRecon` | `rt_js` | Bóc endpoint/tham số/JWT/khoá từ JS phía client |
| `rtRecon` | `rt_triage` | Gom output nuclei/nmap/ffuf/httpx thành bảng ưu tiên, khử trùng, đếm theo mức |
| `rtWeb` | `rt_payload` | Biến thể payload: url, html, js, sql, path, header (mỗi lần một biến thể) |
| `rtWeb` | `rt_compare` | So hai response sau khi bỏ token/thời gian — dùng cho IDOR/phân quyền |
| `rtCreds` | `rt_hash` | Nhận dạng hash + mode hashcat + cảnh báo hash chậm có muối |
| `rtReport` | `rt_notes` | Biên bản append-only, sống ngoài phiên (nguồn để dựng báo cáo) |
| `rtReport` | `rt_report` | Dựng mục báo cáo, kiểm trường bắt buộc (steps phải có command + output) |

### 4e. Bộ công cụ ngành + kỹ năng đọc

| Tool | Việc |
| --- | --- |
| `katz_toolkit` | Trả bộ công cụ của nghề: phần mềm/hệ thống, phương pháp, công thức kèm ký hiệu + đơn vị, checklist bắt buộc, mẫu bàn giao, công cụ riêng của nghề, cách đọc tài liệu của ngành |
| `katz_apply` | Ghép khung + bộ công cụ thành kế hoạch: thứ tự bước đúng ngành, công cụ nên dùng, công thức, checklist, độ đo, bẫy thường gặp |
| `katz_read` | Đọc tài liệu theo cấu trúc nghiệp vụ: bên liên quan, nghĩa vụ, mốc thời hạn, căn cứ dẫn chiếu, rủi ro, số tiền, việc cần làm, chỗ còn thiếu (`sourceId` để đọc bản đã lưu trong kho) |

Phủ: **16/16 family · 50/50 nghề · 47 công thức · 80 mục checklist**. Thêm ngành mới = sửa `knowledge/toolkits.json` (và `canvases.json`), không cần sửa code.

### 4d. Hội đồng đa mô hình — **chỉ dùng khi tích**

Mặc định `councilEnabled: false`. Bật + khai báo provider trong Settings, dòng định dạng `name|baseUrl|model|apiKey[|anthropic]`.

| Tool | Việc |
| --- | --- |
| `katz_council` | 3 vòng: gọi song song N provider (cùng system prompt Katz, nhiệt độ lệch) → chấm cục bộ (văn phong 30%, sản phẩm 15%, số liệu có nhãn 15%, khử trùng lặp 15%, độ dài 10%) + phản biện chéo của model khác (15%) → hoàn thiện bản thắng rồi chấm lại, **bản tệ hơn bị loại** |
| `katz_providers` | `list` (khoá đã che) · `test` (ping, đo độ trễ) · `score` (chấm một đoạn văn) |
| `katz_ask` | Hỏi nhanh một provider, kèm điểm kiểm ngay trên câu trả lời |

Chi phí: mỗi lần chạy = N lời gọi + tối đa 3 lời gọi phản biện + 1 lời gọi hoàn thiện. Câu hỏi nhỏ thì trả lời trực tiếp, đừng gọi hội đồng.

## 5. Kiểm thử

```powershell
node test/smoke.mjs     # audit + plagiarism + escalate + memory (tmp DSH_HOME)
node test/host.mjs      # dựng ctx giả, chạy apply(), gọi thật 7 tool + route
node test/client.mjs    # nạp bundle client bằng __ModuleLoader__ giả, kiểm settings.section
```

Kết quả hiện tại: `smoke ok`, `host ok { sections: 3, tools: 7 }`, `client ok`.

## 6. Cấu trúc

```
index.js              host: prompt section, tool, route, command
client.js             client: trang Settings "Katz" + footer tác giả
lib/config.js         gộp mặc định/cordis/file người dùng
lib/audit.js          bộ dò văn AI + nhịp + cấu trúc
lib/deai.js           sửa cơ học văn AI (bảng rewrites)
lib/facts.js          kiểm số liệu thiếu nhãn / viện dẫn mơ hồ
lib/plagiarism.js     shingle 5-gram, Jaccard + containment, span trùng
lib/escalate.js       vòng leo thang 3 hạng, không lặp chiến lược
lib/brief.js          nén văn bản dài (tiết kiệm token)
lib/memory.js         sổ học, lọc PII, đẩy/kéo đám mây, recall
lib/canvas.js         tra khung nghề (có stopword, khớp mờ)
knowledge/            canvases.json, ai-tells.vi.json (gồm bảng rewrites)
```

## 7. Push lên GitHub

```bash
cd <thư mục này>
git init -b main
git add -A
git commit -m "feat: dsh-katz 1.1.0"
git remote add origin https://github.com/Love-or-tire/dsh-katz.git
git push -u origin main
```

`package.json` đã có `name`, `version`, `icon`, `exports`, `dsh.bundle.patch`, `dsh.client` — cài lại bằng
`npm i github:Love-or-tire/dsh-katz` rồi thêm dòng patch như mục 2.

---

Tác giả: **Love-or-tire** (Katz) · GitHub: <https://github.com/Love-or-tire>
