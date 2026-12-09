# Katz

Bộ luật + 26 tool cho **mọi AI trên máy bạn**: 50 nghề, 16 nhóm ngành, 64 phần mềm chuyên ngành, 39 quy trình đọc kết quả, kỹ năng tra YouTube / tài liệu / cách dùng phần mềm, khung suy luận nâng cao.
Tác giả: **Love-or-tire** · MIT.

## Cài bằng 1 lệnh (không cần clone, không cần mở web)

```bash
npx katz-mcp
```

Nó sẽ **quét mọi AI đang có trên máy** rồi hiện bảng tích:

```
  1. [x] Claude Desktop                 present
  2. [x] Cursor                         present
  3. [ ] Windsurf                       not-installed
  ...
> 3          ← gõ số để bật/tắt
>            ← Enter để cài
```

Cài xong, mở lại app AI là dùng. Trên Windows có thêm bản cửa sổ: `npx katz-mcp install --gui`.

## Dùng hàng ngày

| Lệnh | Việc |
| --- | --- |
| `npx katz-mcp` | quét + bảng tích + cài cho app đã chọn |
| `npx katz-mcp panel` | bảng công tắc 9 nhóm chức năng → http://127.0.0.1:7801 |
| `npx katz-mcp scan` | app nào có UI hiện danh sách/bật tắt |
| `npx katz-mcp caps` | xem công tắc ngay trong terminal |
| `npx katz-mcp doctor` | kiểm trạng thái từng app |
| `npx katz-mcp install --uninstall` | gỡ khỏi mọi app |

## 26 tool (nhóm bật/tắt trong panel)

- **Ngành nghề**: `katz_canvas` (50 nghề) · `katz_toolkit` (công thức + checklist) · `katz_apply` (kế hoạch theo nghề)
- **Đọc kết quả**: `katz_readout` (X-quang, CT, ECG, xét nghiệm, bản vẽ, log…) · `katz_read` · `katz_software` · `katz_competence`
- **Kỹ năng mới**: `katz_youtube` (tra YouTube theo ngành: câu truy vấn, kênh nên chọn, cách lấy transcript) · `katz_docs` (toán tử tìm + nguồn T1–T5) · `katz_howto` (cách dùng phần mềm: menu, phím tắt, fallback) · `katz_reason` (khung suy luận 8 bước + kiểm ngược)
- **Văn phong**: `katz_audit` · `katz_deai` · `katz_claims` · `katz_plagiarism` · `katz_escalate` · `katz_brief`
- **Khác**: `katz_source` (23 cổng tài liệu) · `katz_learn`/`katz_recall` (sổ học) · `katz_council` (hội đồng đa mô hình) · `katz_export` · `katz_status` · `katz_rt` (redteam, mặc định tắt)

## Icon + nhà phát triển

- Claude Desktop: cài xong sẽ thấy **Katz** có icon và dòng **“Của Love-or-tire”** (`Settings → Plugin`).
- Các app khác hiện trong danh sách MCP với tên `katz`.
- Gói chợ: `.claude-plugin/marketplace.json` · `.antigravity-plugin/plugin.json` · `gemini-extension.json` · `server.json` (MCP Registry: `io.github.Love-or-tire/katz`).

## MCP qua HTTP (cho app chỉ nhận remote MCP)

```bash
npx katz-mcp-mcp-http          # hoặc: node mcp-http.js
# endpoint: http://127.0.0.1:8787/mcp
```
Bản công khai: `https://katz-mcp.onrender.com/mcp` (17 tool, dùng cho connector của ChatGPT/Claude web).

## Tài liệu

- [INSTALL.md](INSTALL.md) — cài từng app
- [docs/INSTALL-ALL.md](docs/INSTALL-ALL.md) — bảng 15 app + lệnh riêng
- [docs/DETAIL.md](docs/DETAIL.md) — kiến trúc, dữ liệu, ngưỡng
- [docs/PUBLISH.md](docs/PUBLISH.md) · [docs/PUBLISH-GOOGLE.md](docs/PUBLISH-GOOGLE.md) — nộp chợ

## Kiểm thử

```bash
npm test
```
