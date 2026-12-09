# Làm cho "gõ tên là cài" ở mọi hãng AI

Sự thật cần biết trước: **chỉ những app có chợ/registry mới cho gõ tên để cài**, và mỗi chợ có điều kiện riêng. Dưới đây là việc đã chuẩn bị sẵn trong repo và **đúng 1 lệnh bạn cần chạy** cho từng chợ.

| Chợ / app | Đã có trong repo | Bạn cần làm | Kết quả |
| --- | --- | --- | --- |
| **MCP Registry chính thức** (VS Code, Cursor, Claude… đọc registry này) | `server.json` | `npx -y mcp-publisher publish` (đăng nhập GitHub 1 lần) | Gõ `katz` trong app có tích hợp registry là thấy |
| **Claude Desktop / Claude Code** | `.claude-plugin/marketplace.json` + `dist/katz-plugin` | Add marketplace `Love-or-tire/Katz` (1 lần) | Gõ `katz` trong Plugin là ra, bấm Install |
| **ChatGPT (Apps/Connectors)** | `mcp-http.js` + `apps/chatgpt-app.json` | Host HTTPS + submit app | Sau khi duyệt, gõ `katz` trong ChatGPT là thấy |
| **Anthropic Connectors Directory** | `server.json` + trang docs | Gửi form directory (cần MCP HTTPS công khai) | Claude web/desktop gõ `katz` trong Connectors |
| **Cursor / Windsurf / VS Code / Cline / Zed / Antigravity** | Bộ cài `install` + panel | Không có chợ bên thứ ba | Đã cài bằng 1 dòng lệnh, hiện trong danh sách MCP |

---

## 1. MCP Registry chính thức — đường ngắn nhất tới "gõ tên là cài"

Registry: <https://registry.modelcontextprotocol.io> · manifest đã có: `server.json` (name `io.github.Love-or-tire/katz`).

```bash
# 1) đăng nhập bằng GitHub (mở trình duyệt, 1 lần)
npx -y mcp-publisher login github

# 2) publish (đọc server.json ở thư mục gốc repo)
npx -y mcp-publisher publish

# 3) kiểm tra
curl "https://registry.modelcontextprotocol.io/v0/servers?search=katz"
```

Lưu ý: bản `stdio` trỏ tới gói npm `katz-mcp`, nên **phải publish npm** trước:

```bash
npm publish --access public     # cần token npm: npm login
```

Nếu muốn registry trỏ thẳng GitHub (không qua npm), đổi `packages[0]` thành:
```json
{ "registryType": "github", "identifier": "Love-or-tire/Katz", "transport": { "type": "stdio" } }
```

## 2. Anthropic Connectors Directory (Claude web + desktop)

Điều kiện: MCP **HTTPS công khai** + trang privacy/support + mô tả tool rõ ràng.

```bash
# host
HOST=0.0.0.0 PORT=8787 node mcp-http.js
cloudflared tunnel --url http://127.0.0.1:8787     # hoặc nginx + certbot
curl https://<domain>/health                       # ok:true
```

Sau đó gửi theo hướng dẫn của Anthropic (Connectors Directory submission) với:
- Server URL: `https://katz-mcp.onrender.com/mcp`
- Trang chính sách: thêm file `PRIVACY.md` (đã có mẫu bên dưới)
- Icon: `https://raw.githubusercontent.com/Love-or-tire/Katz/main/icon.png`

## 3. ChatGPT (Apps/Connectors)

ChatGPT chỉ nhận MCP từ xa. Metadata đã soạn ở `apps/chatgpt-app.json`.

1. Host `mcp-http.js` như mục 2 (HTTPS).
2. Trong ChatGPT → Settings → Connectors → Advanced/Developer mode → **Add connector** với URL `https://katz-mcp.onrender.com/mcp` → dùng được ngay cho tài khoản của bạn.
3. Muốn **mọi người gõ `katz` là thấy**: tạo app trong Apps SDK, khai MCP URL + icon + privacy + support → gửi duyệt.

## 4. Claude Desktop / Claude Code — marketplace (đã chạy được ngay hôm nay)

```
Claude Desktop: Settings → Plugin → … → Add marketplace → Love-or-tire/Katz → gõ "katz" → Install
Claude Code   : /plugin marketplace add Love-or-tire/Katz
                /plugin install katz@katz-marketplace
```

## 5. Vì sao Cursor/Windsurf/Zed không có "gõ tên là cài"

Các app đó chỉ có **danh sách MCP server** do người dùng khai báo (hoặc đọc từ MCP Registry nếu bản của họ có tích hợp). Không có chợ plugin bên thứ ba để nộp. Vì vậy Katz đi đường: **publish registry** (mục 1) + **installer 1 dòng**.

```powershell
irm https://raw.githubusercontent.com/Love-or-tire/Katz/main/install.ps1 | iex
```
```bash
curl -fsSL https://raw.githubusercontent.com/Love-or-tire/Katz/main/install.sh | sh
```

---

## Tóm lại: 3 lệnh để mở khoá "gõ tên là cài"

```bash
npm login && npm publish --access public
npx -y mcp-publisher login github && npx -y mcp-publisher publish
# rồi thêm marketplace vào Claude như mục 4
```

Tác giả: **Love-or-tire** · https://github.com/Love-or-tire/Katz
