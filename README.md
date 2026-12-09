# Katz

> **Cài trong 1 dòng — không cần biết gì: [xem INSTALL.md](INSTALL.md)**
>
> **Cài xong là có icon + "Của Love-or-tire" trong Claude — không cần bấm gì thêm.**
> Script tự: tải mã → đóng gói extension `.dxt` → chép vào `Claude Extensions\katz` của **mọi profile Claude** (bản Store `%LOCALAPPDATA%\Claude-Data\*` và bản thường `%APPDATA%\Claude`) → xoá entry `mcpServers` trùng.
> Hỗ trợ: Claude Desktop · Cursor · Windsurf · VS Code · Cline · Zed · Continue · **Google Antigravity** · **ChatGPT/Codex**.
>
> | Máy | Dán vào Terminal / PowerShell |
> | --- | --- |
> | **Windows** | `irm https://raw.githubusercontent.com/Love-or-tire/Katz/main/install.ps1 \| iex` |
> | **macOS** | `curl -fsSL https://raw.githubusercontent.com/Love-or-tire/Katz/main/install.sh \| sh` |
> | **Linux** | `curl -fsSL https://raw.githubusercontent.com/Love-or-tire/Katz/main/install.sh \| sh` |
>
> Script tự tìm app AI trên máy, thêm Katz vào từng app (có backup), tạo sẵn `Katz-plugin.zip` cho Claude Desktop. Xong thì **thoát hẳn app AI rồi mở lại**.
**Katz** là bộ luật + công cụ dùng cho **mọi AI**, không riêng một hãng nào: cùng một bộ luật chạy như nhau trên DeepSeek, OpenAI, Claude, Gemini, Qwen, Llama local hay bất kỳ endpoint OpenAI-compatible nào.

- Chạy trong DeepSeek Harness: plugin này (system prompt + 25 tool + trang cài đặt).
- Chạy ở nơi khác: `katz.prompt.md` — dán vào Custom instructions / Project instructions / `system_instruction` / system message của bất kỳ model nào. Bản nén `docs/katz.prompt.compact.md` (~1.4k token) cho cửa sổ ngữ cảnh hẹp.

Phiên bản: **2.4.0**. Ảnh icon: `icon.png` (512×512, đã bỏ đốm sáng Gemini ở góc dưới-phải, bo góc mềm).

## Gõ tên "katz" là cài — trạng thái thật của từng hãng

| Hãng / app | Gõ tên ở đâu | Điều kiện |
| --- | --- | --- |
| **Claude Desktop / Claude Code** | Settings → Plugin → thêm marketplace `Love-or-tire/Katz` → gõ `katz` | làm 1 lần (repo đã có `.claude-plugin/marketplace.json`) |
| **MCP Registry chính thức** (VS Code, Cursor, Claude… đọc registry) | gõ `katz` trong app có tích hợp registry | chạy `npx -y mcp-publisher publish` sau khi `npm publish` |
| **ChatGPT (Apps)** | Settings → Connectors → thêm `https://katz-mcp.onrender.com/mcp` | phải host `mcp-http.js` + HTTPS; vào danh mục công khai thì gửi duyệt |
| **Cursor · Windsurf · VS Code · Cline · Zed · Antigravity** | chỉ có danh sách MCP (không có chợ) | cài bằng 1 dòng lệnh bên dưới |

Chi tiết + lệnh publish: **[docs/PUBLISH.md](docs/PUBLISH.md)** · Marketplace: **[docs/MARKETPLACE.md](docs/MARKETPLACE.md)**
## 0. Nhóm năng lực

1. **Sản phẩm đa ngành** — ghim vai, 17 family + 50 nghề, khung canvas, chống bịa số liệu.
2. **Bộ công cụ mọi ngành** — 16 nhóm ngành × (phần mềm · phương pháp · 47 công thức có ký hiệu · 80 mục checklist · mẫu bàn giao · cách đọc tài liệu) + công cụ riêng cho từng nghề.
3. **Năng lực phần mềm** — 21 lĩnh vực · 64 phần mềm (PACS, Excel, ETABS, Figma, Burp, MISA…) với những gì phải đọc trên màn hình, đơn vị, lỗi thường gặp; 39 quy trình đọc kết quả (X-quang, CT, ECG, xét nghiệm, bản vẽ, PLC, SCADA, kho, lương, AML, địa chính…) gồm tiền đề → trình tự → báo cáo → cờ đỏ.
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

## 2. Cài bằng giao diện (Windows, 1 cú nhấp)

```
installer\Katz-Setup.cmd      ← nhấp đôi
```

Cửa sổ **Katz Setup** hiện danh sách app tìm thấy trên máy (Claude Desktop, Cursor, Windsurf, VS Code, Cline, Zed, Continue) kèm trạng thái:

| Nút | Việc |
| --- | --- |
| `Kiểm tra lại` | Quét lại app + trạng thái (installed / would-install / manual) |
| `Cài cho mục đã chọn` | Thêm mục `katz` vào cấu hình MCP của các app được tích (có backup) |
| `Gỡ khỏi mục đã chọn` | Chỉ xoá mục `katz`, giữ nguyên cấu hình khác |
| `Xuất bộ luật (app không MCP)` | Sinh bộ luật cho ChatGPT/Gemini/Copilot để dán vào Custom instructions |

Không cần giao diện: `installer\Katz-Setup.ps1 -Headless` in bảng trạng thái; `-Action install -Targets claude-desktop,cursor` cài trực tiếp.

### Claude Desktop — cài dạng Plugin (hiện trong mục Extensions/Plugins)

Bản Claude Desktop mới (Microsoft Store) **không hiện MCP server trong danh sách plugin**: nó dùng hệ plugin riêng (`.claude-plugin/plugin.json` + `.mcp.json`). Katz đã đóng gói sẵn:

```powershell
cd <thư mục repo>
node scripts/build-claude-plugin.mjs     # → dist/katz-plugin.zip  (~473 KB, tự chứa, không cần npm install)
```

Rồi trong Claude Desktop: **Settings → Extensions (hoặc Plugins) → Install from file / Advanced → chọn `dist/katz-plugin.zip`** → bật plugin → thoát hẳn app và mở lại.

Gói gồm: `.claude-plugin/plugin.json` (tên, mô tả, icon, tác giả) · `.mcp.json` (`command: node`, `args: ${CLAUDE_PLUGIN_ROOT}/mcp.js`) · `skills/katz/SKILL.md` (bộ luật để Claude tự áp dụng) · `mcp.js` + `lib/` + `knowledge/` (19 tool, không dependency).
### Bảng điều khiển + công tắc (dùng cho MỌI app, mọi máy)

```bash
node bin/katz.js panel      # mở http://127.0.0.1:7801
node bin/katz.js scan       # app nào trên máy có UI hiện danh sách/bật tắt
node bin/katz.js caps       # xem nhanh công tắc trong terminal
```

Panel (web localhost, app AI nào có trình duyệt cũng mở được):

- **8 nhóm chức năng có công tắc**: Lõi & xuất bộ luật · Khung ngành nghề · Đọc tài liệu & kết quả · Kiểm duyệt văn phong · Sổ học · Kho tài liệu chính thống · Hội đồng đa mô hình · Redteam.
- Công tắc ghi vào **`katz.config.json`** cạnh `mcp.js`; MCP server lọc `tools/list` theo file này → **mọi app đọc chung một bộ công tắc**, không phải bật từng app.
- Bảng app phát hiện được kèm **Cài cho app đang bật / Gỡ khỏi tất cả / Quét lại**; cài luôn extension Claude (icon + Love-or-tire).
## 2b. Hiện trong mục Plugin của app (gõ "katz" là ra)

| App | Cách để gõ `katz` là thấy |
| --- | --- |
| **Claude Desktop** | Settings → Plugin → dấu **…** → **Add marketplace** → `Love-or-tire/Katz` → gõ `katz` → Install (cần icon: xem mục 2) |
| **Claude Code** | `/plugin marketplace add Love-or-tire/Katz` → `/plugin install katz@katz-marketplace` |
| **ChatGPT Desktop/web** | Chỉ nhận MCP từ xa: `HOST=0.0.0.0 PORT=8787 node mcp-http.js` + HTTPS (cloudflared/nginx) → Connector URL `https://katz-mcp.onrender.com/mcp`; muốn vào chợ thì gửi duyệt Apps SDK |
| Cursor · Windsurf · VS Code · Cline · Zed · Antigravity | Không có chợ plugin → đã cài tự động, hiện trong danh sách MCP |

Chi tiết + giới hạn thật của từng app: [docs/MARKETPLACE.md](docs/MARKETPLACE.md). Repo đã có `.claude-plugin/marketplace.json` (tên marketplace `katz-marketplace`).
## 3. Cài bằng link (không cần tải thủ công)

**DeepSeek Harness (plugin + trang Settings):**
```powershell
cd $env:USERPROFILE\.dsh\profiles\desktop
npm install github:Love-or-tire/Katz
```
rồi thêm vào `cordis.patch.yml`:
```yaml
- insert:
    - id: katz
      name: dsh-katz
      inject: [systemPrompt, tools]
```
`package.json` đã khai `dsh.install` (git + tarball) và `dsh.compatibility` như plugin mẫu, nên trình quản lý plugin đọc được link trực tiếp.

**AI desktop bất kỳ (MCP):**
```powershell
npx -y github:Love-or-tire/Katz katz install
```
hoặc clone rồi cài:
```powershell
git clone https://github.com/Love-or-tire/Katz.git $env:USERPROFILE\Katz
node $env:USERPROFILE\Katz\bin\katz.js install
```

**Chỉ dán bộ luật (ChatGPT / Gemini / Copilot):** `npx -y github:Love-or-tire/Katz katz prompt --target chatgpt`, hoặc copy `katz.prompt.md`.

## 4. Cài / gỡ thủ công (từng app)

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

## 5. Cài lại từ GitHub (đường ngắn nhất)

```powershell
# 1. Lấy mã
git clone https://github.com/Love-or-tire/Katz.git $env:USERPROFILE\Katz

# 2. Cài cho mọi AI desktop đang có (tự ghi cấu hình MCP, có backup)
node $env:USERPROFILE\Katz\bin\katz.js install

# 3. Hoặc mở giao diện
$env:USERPROFILE\Katz\installer\Katz-Setup.cmd

# 4. Kiểm tra
node $env:USERPROFILE\Katz\bin\katz.js doctor
```

Cập nhật về sau: `cd $env:USERPROFILE\Katz; git pull; node bin\katz.js install` (idempotent, không mất sổ học).
## 6. Cấu hình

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

<!-- INVENTORY:START (sinh tự động bởi node test/gen-inventory.mjs — đừng sửa tay) -->

## Danh mục tri thức đi kèm

| Nhóm | Số lượng | Nguồn |
| --- | --- | --- |
| Khung ngành nghề (canvas) | **16 nhóm · 50 nghề** | `knowledge/canvases.json` |
| Bộ công cụ ngành | **47 công thức · 80 mục checklist** | `knowledge/toolkits.json` |
| Năng lực phần mềm | **21 lĩnh vực · 64 phần mềm** | `knowledge/competence.json` |
| Quy trình đọc kết quả | **39 quy trình · 238 bước** | `knowledge/competence.json` |
| Kho tài liệu chính thống | **23 cổng thông tin** | `knowledge/official-sources.json` |
| Bộ dò văn AI | **31 luật** (7 nhóm + bảng thay thế) | `knowledge/ai-tells.vi.json` |

### Ngành nghề → nhóm khung

| Nhóm | Nghề |
| --- | --- |
| Phần mềm / dữ liệu | Lập trình viên · Kỹ sư Trí tuệ nhân tạo · Kỹ sư dữ liệu · Chuyên viên an ninh mạng · Quản trị viên hệ thống |
| Y tế / sức khoẻ | Bác sĩ đa khoa · Dược sĩ · Điều dưỡng viên · Bác sĩ nha khoa · Chuyên viên tâm lý · Kỹ thuật viên xét nghiệm · Bác sĩ đa khoa (tư vấn cộng đồng) |
| Giáo dục / đào tạo | Giảng viên đại học · Giáo viên phổ thông · Giáo viên mầm non · Chuyên viên đào tạo |
| Tài chính / kế toán | Chuyên viên tài chính · Kế toán - Kiểm toán |
| Marketing / bán hàng | Chuyên viên Marketing · Nhân viên kinh doanh |
| Xây dựng / kỹ thuật | Kỹ sư xây dựng · Kiến trúc sư · Kỹ sư cơ khí · Kỹ sư điện - điện tử · Kỹ sư hóa học · Kỹ sư môi trường · Thợ điện - Kỹ thuật viên bảo trì · Thợ cơ khí - Hàn · Kiến trúc sư (nội thất) |
| Thiết kế / UX | Nhà thiết kế đồ họa |
| Pháp lý | Luật sư · Thẩm phán - Kiểm sát viên · Công chứng viên |
| Hành chính / thủ tục | Cán bộ công chức · Chuyên viên hành chính |
| Truyền thông / sáng tạo | Nhà báo - Phóng viên · Biên tập viên · Đạo diễn - Quay phim · Nhạc sĩ - Ca sĩ |
| Du lịch / khách sạn / F&B | Hướng dẫn viên du lịch · Quản lý khách sạn - Nhà hàng · Đầu bếp chuyên nghiệp |
| Vận tải / hàng không | Phi công - Tiếp viên hàng không · Tài xế vận tải |
| Nông nghiệp / thực phẩm | Kỹ sư nông nghiệp |
| Khoa học / nghiên cứu | Nhà nghiên cứu khoa học |
| Nhân sự / quản lý dự án | Chuyên viên nhân sự · Quản lý dự án |
| Chuỗi cung ứng / xuất nhập khẩu | Chuyên viên chuỗi cung ứng · Chuyên viên xuất nhập khẩu |

### Phần mềm chuyên ngành (biết đọc gì trên màn hình)

| Lĩnh vực | Phần mềm | Quy trình đọc |
| --- | --- | --- |
| Chẩn đoán hình ảnh | PACS viewer · HIS/RIS · Máy xét nghiệm + LIS | xray-chest, xray-bone, ct-basic, mri-basic, ultrasound, ecg |
| Thiết kế / đồ hoạ | Figma · Photoshop / Lightroom · Illustrator / InDesign | photo-edit, print-artwork |
| Dựng phim / âm thanh | Premiere Pro / DaVinci Resolve · After Effects · Audition / Audacity | video-timeline, audio-mix |
| CAD / kỹ thuật | AutoCAD · Revit / ArchiCAD · ETABS / SAP2000 · SolidWorks / Inventor · TIA Portal / PLC & Proteus / Altium | cad-drawing, pcb-schematic |
| Dữ liệu / văn phòng | Excel / Google Sheets · Power BI / Tableau · SPSS / RStudio / Jupyter · SQL client | spreadsheet-model, dashboard |
| ERP / kế toán | MISA / Fast / Bravo · SAP FI/CO, Odoo, 1C | financial-statements |
| GIS / trắc địa | ArcGIS / QGIS · Máy toàn đạc / GNSS + phần mềm xử lý | map-layer |
| An ninh mạng | Burp Suite / Caido · Wireshark / tcpdump · nmap / nuclei / ffuf · Ghidra / x64dbg / Frida | log-trace, http-exchange |
| Hành chính / văn bản | Hệ thống văn bản điều hành / dịch vụ công · Ký số + lưu trữ | official-letter |
| Nghiên cứu | Zotero / Mendeley · OSF / tiền đăng ký | research-paper |
| Sản xuất / nhà máy | MES · SCADA / HMI · Máy CNC + phần mềm CAM · Máy đo 3 chiều CMM + SPC | qc-report, plc-ladder, scada-alarm |
| Năng lượng / môi trường | ETAP / PSS/E · PVsyst / phần mềm thiết kế PV · Quan trắc môi trường + AERMOD/ENVI | energy-bill, env-monitoring |
| Vận tải / logistics | TMS · WMS · Telematics / giám sát hành trình | inventory-report, route-sheet |
| Khách sạn / F&B | PMS · POS nhà hàng + quản lý kho F&B · HACCP log + nhiệt kế thực phẩm | haccp-log, pms-report |
| Giáo dục / vận hành đào tạo | LMS · SIS · Authoring | lms-report, exam-matrix |
| Tài chính / ngân hàng | Core banking · Hệ thống AML / phòng chống rửa tiền · Bloomberg / Refinitiv + Excel add-in | aml-alert |
| Nhân sự / tiền lương | HRIS · Phần mềm tính lương + BHXH điện tử · ATS | payroll-check, hr-funnel |
| Phát sóng / sự kiện | OBS / vMix / ATEM switcher · Pro Tools / Nuendo · FFmpeg | signal-chain, broadcast-log |
| Hành nghề luật / hồ sơ vụ việc | Phần mềm quản lý hồ sơ vụ việc · Tra cứu văn bản/ án lệ · Ký số + OCR hồ sơ | case-file |
| Dịch vụ công / hành chính số | Cổng dịch vụ công + VNeID · Hệ thống quản lý văn bản điều hành · GIS hành chính / bản đồ địa chính | land-record |
| Phòng thí nghiệm / chất lượng | LIMS · SPC / biểu đồ kiểm soát · Thiết bị hiệu chuẩn + ISO/IEC 17025 | qc-report, env-monitoring |

### Quy trình đọc kết quả

| id | Đọc gì | Bước | Cờ đỏ |
| --- | --- | --- | --- |
| `xray-chest` | Đọc X-quang ngực (phổi, tim, màng phổi) | 8 | 5 |
| `xray-bone` | Đọc X-quang xương khớp | 6 | 3 |
| `ct-basic` | Đọc CT | 6 | 4 |
| `mri-basic` | Đọc MRI | 6 | 3 |
| `ultrasound` | Đọc siêu âm | 6 | 3 |
| `ecg` | Đọc ECG (điện tâm đồ) 12 chuyển đạo | 7 | 4 |
| `lab-panel` | Đọc bảng xét nghiệm | 7 | 5 |
| `cad-drawing` | Đọc bản vẽ kỹ thuật | 7 | 3 |
| `spreadsheet-model` | Đọc mô hình bảng tính | 6 | 3 |
| `video-timeline` | Đọc timeline dựng phim | 6 | 3 |
| `log-trace` | Đọc log hệ thống | 6 | 3 |
| `http-exchange` | Đọc một cặp request/response | 5 | 3 |
| `financial-statements` | Đọc báo cáo tài chính | 6 | 3 |
| `photo-edit` | Đọc và chỉnh ảnh | 6 | 3 |
| `audio-mix` | Đọc bản trộn âm thanh | 6 | 3 |
| `pcb-schematic` | Đọc sơ đồ nguyên lý / PCB | 6 | 3 |
| `dashboard` | Đọc dashboard phân tích | 6 | 3 |
| `map-layer` | Đọc lớp bản đồ | 6 | 3 |
| `official-letter` | Đọc văn bản hành chính | 6 | 3 |
| `research-paper` | Đọc bài báo khoa học | 6 | 3 |
| `print-artwork` | Đọc file in | 6 | 3 |
| `qc-report` | Đọc báo cáo kiểm chất lượng (CMM/ đo lường) | 6 | 3 |
| `plc-ladder` | Đọc chương trình PLC (ladder/FBD) | 6 | 3 |
| `scada-alarm` | Đọc alarm và trend SCADA | 6 | 3 |
| `energy-bill` | Đọc hoá đơn điện | 6 | 3 |
| `env-monitoring` | Đọc kết quả quan trắc môi trường | 6 | 3 |
| `inventory-report` | Đọc báo cáo tồn kho | 6 | 3 |
| `route-sheet` | Đọc lệnh điều vận/ route sheet | 6 | 3 |
| `haccp-log` | Đọc log HACCP | 6 | 3 |
| `pms-report` | Đọc báo cáo khách sạn (PMS) | 6 | 3 |
| `lms-report` | Đọc báo cáo LMS | 6 | 3 |
| `exam-matrix` | Đọc ma trận đề/ ngân hàng câu hỏi | 6 | 3 |
| `aml-alert` | Đọc cảnh báo AML | 6 | 3 |
| `payroll-check` | Kiểm bảng lương | 6 | 3 |
| `hr-funnel` | Đọc phễu tuyển dụng | 6 | 3 |
| `signal-chain` | Đọc chuỗi tín hiệu phát sóng | 6 | 3 |
| `broadcast-log` | Đọc log phát sóng | 6 | 3 |
| `case-file` | Đọc hồ sơ vụ việc | 6 | 3 |
| `land-record` | Đọc hồ sơ địa chính | 6 | 3 |

### Cổng thông tin chính thống

Cơ sở dữ liệu quốc gia về pháp luật (Bộ Tư pháp) · Văn bản quy phạm pháp luật — Cổng Chính phủ · Công báo nước CHXHCN Việt Nam · Cổng thông tin điện tử Chính phủ · Bộ Tư pháp · Viện Tiêu chuẩn Chất lượng Việt Nam (STAMEQ) — TCVN · Bộ Giáo dục và Đào tạo · Tra cứu văn bằng, chứng chỉ — Bộ GD&ĐT · Bộ Y tế · Cục Quản lý Dược — Bộ Y tế · Bộ Tài chính · Cục Thuế — chính sách thuế và tra cứu · Tổng cục Hải quan · Ngân hàng Nhà nước Việt Nam · Tổng cục Thống kê · Bộ Lao động — Thương binh và Xã hội · Bộ Xây dựng · Bộ Công Thương · Bộ Nông nghiệp và Phát triển nông thôn · Bộ Nông nghiệp và Môi trường (hợp nhất 2025) · Bộ Kế hoạch và Đầu tư · Cổng thông tin quốc gia về đăng ký doanh nghiệp · Bộ Khoa học và Công nghệ

<!-- INVENTORY:END -->

---

Tác giả: **Love-or-tire** (Katz) · GitHub: <https://github.com/Love-or-tire>
