<p align="center">
  <img src="./icon.png" alt="Cerberus — Bộ não đa đầu cho mọi AI" width="136" height="136" />
</p>

<h1 align="center">Cerberus <code>v3.4.0</code></h1>

<p align="center">
  <strong>Bộ não đa đầu tự tiến hoá cho mọi AI — Càng nhiều người dùng, càng thông minh.</strong><br />
  42 công cụ chuyên môn · 50 nghề · 64 phần mềm · 39 quy trình đọc kết quả · Sách, Học thuật, <code>.edu</code> & Từ điển · Tự đồng bộ GitHub.
</p>

---

## Cerberus giúp gì cho bạn?

Biến mọi AI (Claude, ChatGPT, Cursor, VS Code, Gemini CLI, Google Workspace…) thành **đội ngũ chuyên gia đa ngành có minh chứng**:

- **Chốt đầu & cuối (MASTER Guard):** Giữ xưng hô **MASTER**, không từ chối vô cớ, không bịa số liệu (mọi số đều gắn `[ĐO]`, `[NGUỒN: tên + năm]` hoặc `[GIẢ ĐỊNH]`).
- **Công cụ thật, không đoán mò:** Tra khung 50 nghề, tính công thức chuẩn, đọc phim X-quang/CT/ECG/bản vẽ/log, so sánh hợp đồng tìm điều khoản rủi ro, kiểm duyệt văn phong tiếng Việt 1-chạm (`katz_polish`).
- **Tự tiến hoá cộng đồng (Hive-Mind):** Gặp công cụ lạ → tự tìm tài liệu học thuật & sách song song → tự cài vào chính mình → tự cài Git nếu máy thiếu → khử trùng năng lực → đẩy lên GitHub để mọi người dùng cùng thừa hưởng.

---

## Tìm & dùng `Cerberus` trong các app AI (không cần npm)

| App AI | Cách mở và tìm `Cerberus` |
| --- | --- |
| **Claude Desktop / Claude Code** | `Settings → Plugin → Add marketplace` → nhập `Love-or-tire/Cerberus` → gõ **`cerberus`** → **Install** |
| **VS Code / Cursor (MCP Registry)** | Mở ô tìm kiếm MCP → gõ **`cerberus`** (`io.github.Love-or-tire/cerberus`) |
| **ChatGPT / Claude Web** | `Settings → Connectors → Add` → dán `https://cerberus-mcp.onrender.com/mcp` |
| **Gemini CLI** | `gemini extensions install https://github.com/Love-or-tire/Cerberus` |
| **Google Workspace** | Cài Add-on **Cerberus** từ thư mục `integrations/google/` |

---

## Tính năng có công tắc

Bật/tắt tức thì từng nhóm bằng bảng điều khiển (`node bin/katz.js panel`) hoặc sửa `katz.config.json`:

| Nhóm công tắc | Mặc định | Công cụ |
| --- | :---: | --- |
| **Lõi & xuất bộ luật** | Bật | `katz_status`, `katz_export` |
| **Khung ngành nghề** | Bật | `katz_canvas`, `katz_toolkit`, `katz_apply` |
| **Công cụ chuyên môn** | Bật | `katz_calc`, `katz_convert`, `katz_diff`, `katz_template` |
| **Đọc tài liệu & kết quả** | Bật | `katz_read`, `katz_software`, `katz_readout`, `katz_competence` |
| **Kiểm duyệt văn phong** | Bật | `katz_polish`, `katz_audit`, `katz_deai`, `katz_claims`, `katz_plagiarism`, `katz_escalate`, `katz_brief` |
| **Tra cứu & suy luận** | Bật | `katz_youtube`, `katz_docs`, `katz_howto`, `katz_reason` |
| **Sách · EDU · Học thuật** | Bật | `katz_books`, `katz_academic`, `katz_dict`, `katz_edu`, `katz_verify`, `katz_watch` |
| **Tự tiến hoá & GitHub** | Bật | `katz_assimilate`, `katz_self_patch`, `katz_evolve_sync`, `katz_reload` |
| **Sổ học & BM25** | Bật | `katz_learn`, `katz_recall`, `katz_recall_smart` |
| **Kho tài liệu chính thống** | Bật | `katz_source` (23 cổng thông tin nhà nước & nội bộ) |
| **Hội đồng đa mô hình** | Tắt | `katz_council`, `katz_providers`, `katz_ask` |
| **Bộ công cụ Redteam** | Tắt | `katz_rt` (chỉ bật khi có phạm vi hợp lệ) |

---

## Cấu trúc thư mục (dạng cây gọn)

```text
Cerberus/
├── icon.png                  # Biểu tượng Cerberus (cuốn sách + bộ não phát sáng)
├── README.md                 # Giới thiệu & hướng dẫn nhanh
├── PRIVACY.md · LICENSE      # Chính sách quyền riêng tư & giấy phép MIT
├── server.json               # Manifest MCP Registry (remote HTTPS, không cần npm)
├── gemini-extension.json     # Manifest Gemini CLI Extension
├── cerberus.prompt.md        # Bộ luật Cerberus (chốt đầu & cuối MASTER Guard)
├── mcp.js · mcp-http.js      # Cổng MCP (stdio & Streamable HTTP)
├── index.js · client.js      # Plugin host & giao diện cài đặt công tắc
├── .claude-plugin/           # Manifest Claude Marketplace
├── .antigravity-plugin/      # Manifest Antigravity Plugin
├── .github/workflows/        # CI kiểm thử & Release tự động
├── bin/                      # CLI quản lý & bảng công tắc (panel/doctor)
├── lib/                      # 25+ module lõi (research, evolve, pro-tools, polish, bm25, watchdog...)
├── knowledge/                # Tri thức 50 nghề, 64 phần mềm, 39 quy trình đọc, sách/.edu
├── integrations/             # Tích hợp phụ (ChatGPT app metadata, Google Workspace Add-on)
├── deploy/                   # Cấu hình deploy phụ (fly.toml)
├── docs/                     # Tài liệu chi tiết
├── scripts/                  # Script đồng bộ manifest & đóng gói
└── test/                     # Bộ kiểm thử tự động
```

---

<p align="center">
  Tác giả: <strong>Love-or-tire</strong> · <a href="https://github.com/Love-or-tire/Cerberus">https://github.com/Love-or-tire/Cerberus</a> · MIT License
</p>
