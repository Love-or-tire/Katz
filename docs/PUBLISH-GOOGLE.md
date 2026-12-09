# Đưa Katz vào "chợ của Google" — 3 đường thật, kèm cái đã làm sẵn

Google **không có** chợ AI kiểu Anthropic/OpenAI cho Gemini. Muốn "gõ là thấy" thì phải vào một trong ba chợ dưới đây, mỗi chợ một điều kiện.

| Chợ | Người dùng gõ `katz` ở đâu | Điều kiện | Trạng thái trong repo |
| --- | --- | --- | --- |
| **Google Workspace Marketplace** | marketplace.google.com → tìm `katz` → cài cho Gmail/Drive/Calendar/Chat | Add-on Apps Script + OAuth verification + review | ✅ Đã có `google/workspace-addon/` (manifest + code gọi MCP) |
| **Gemini CLI Extensions** | `gemini extensions install https://github.com/Love-or-tire/Katz` | không cần duyệt | ✅ Đã có `gemini-extension.json` |
| **Google Cloud Marketplace** (Vertex AI / Agentspace agent) | console.cloud.google.com → Marketplace → tìm `katz` | Đăng ký partner + verification doanh nghiệp | 🟡 Cần hồ sơ doanh nghiệp của bạn |

Còn **Gemini web (gemini.google.com)**: chỉ có **Gems** (prompt), **chưa** nhận MCP/plugin bên thứ ba → đường duy nhất là dán `katz.prompt.md` vào Gems → Instructions.

---

## 1. Workspace Marketplace (đường nhanh nhất để có "chợ Google")

Đã dựng sẵn add-on: `google/workspace-addon/`

- `appsscript.json` — manifest add-on (homepage trigger + Chat + Gmail/Drive/Calendar, `urlFetchWhitelist` tới MCP endpoint).
- `Code.gs` — gọi MCP JSON-RPC qua `UrlFetchApp`: `katz_apply` (kế hoạch theo nghề), `katz_readout` (quy trình đọc X-quang/CT/ECG…), `katz_audit` (chấm văn phong), và `onMessage` cho Google Chat (`katz <nghề> | <việc>`).

### Các bước nộp (mỗi bước 1 cú bấm, cần account Google của bạn)

1. **Đẩy code lên Apps Script**: `npm i -g @google/clasp` → `clasp login` → `cd google/workspace-addon && clasp create --type standalone` → `clasp push`.
2. **Bật Marketplace SDK** trong project Cloud tương ứng: Console → APIs & Services → *Google Workspace Marketplace SDK* → điền **App configuration** (tên Katz, icon, mô tả, categories) → **Store listing** (ảnh, ngôn ngữ, URL chính sách).
3. **OAuth consent screen**: thêm scope
   - `script.external_request` (gọi MCP)
   - `chat.bot` (nếu dùng Chat)
   → chọn *External*, thêm test users, rồi **Publish** (verification nếu dùng scope nhạy cảm; `external_request` thường chỉ cần review nhẹ).
4. **Deploy**: Apps Script → Deploy → *Test deployments* để thử; rồi **Marketplace SDK → Publish** (chọn Public/Private).
5. **Điền listing** (copy nguyên khối dưới), bấm **Submit for review**. Thường 1–5 ngày làm việc.

### Nội dung listing (copy-paste)

```
Tên ứng dụng:        Katz
Nhà phát triển:      Love-or-tire
Website:             https://github.com/Love-or-tire/Katz
Chính sách riêng tư: https://github.com/Love-or-tire/Katz/blob/main/PRIVACY.md
Điều khoản:          https://github.com/Love-or-tire/Katz/blob/main/LICENSE
Hỗ trợ:              https://github.com/Love-or-tire/Katz/issues
Mô tả ngắn:          Bộ luật + 27 tool đa ngành cho công việc chuyên môn (50 nghề).
Mô tả dài:           Katz tra khung chuyên môn theo nghề, đọc tài liệu theo quy trình
                     nghiệp vụ (X-quang, CT, ECG, bảng xét nghiệm, bản vẽ, log…),
                     kiểm số liệu thiếu nhãn, sửa văn AI, chống đạo văn, tra 23 cổng
                     tài liệu chính thống. Chạy qua MCP endpoint của bạn.
Danh mục:            Productivity, Education, Business tools
Ngôn ngữ:            Tiếng Việt, English
Logo:                https://raw.githubusercontent.com/Love-or-tire/Katz/main/icon.png
```

> Endpoint mặc định trong `Code.gs` là `https://katz-mcp.onrender.com/mcp`. Đổi bằng Script Property `KATZ_MCP_URL` (nên dùng domain Render/Fly ổn định, **không** dùng tunnel `trycloudflare` vì nó đổi liên tục).

## 2. Gemini CLI Extensions (dùng được ngay, không cần duyệt)

```bash
gemini extensions install https://github.com/Love-or-tire/Katz
gemini extensions list
```
Manifest `gemini-extension.json` khai MCP server trỏ `${extensionPath}/mcp.js` và nạp `katz.prompt.md` làm context.

## 3. Google Cloud Marketplace (Vertex AI / Agentspace)

Dành cho doanh nghiệp: agent đóng gói theo ADK, khai `mcp_servers` trỏ endpoint HTTPS của bạn, rồi tạo listing trong Cloud Marketplace (cần **partner verification**, thường vài tuần). Nếu bạn có MST/doanh nghiệp, mình soạn hồ sơ theo mẫu; nếu chưa, bỏ qua đường này.

---

## Tóm lại

- **Nhanh nhất**: `google/workspace-addon/` → 5 bước ở trên → có tên trong **Workspace Marketplace**, người dùng gõ `katz` là thấy.
- **Ngay lập tức**: Gemini CLI 1 lệnh + Antigravity tự cấu hình + dán `katz.prompt.md` cho Gemini web.
- **Doanh nghiệp**: Cloud Marketplace (cần partner).

Tác giả: **Love-or-tire** · https://github.com/Love-or-tire/Katz
