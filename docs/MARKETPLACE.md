# Hiện Katz trong mục Plugin của app AI — thật và giới hạn

Mục tiêu: vào **Plugin / Extensions / Connectors** của app, gõ `katz` là thấy dự án và bấm cài.

## 1. Sự thật về "gõ là ra" (đọc 30 giây)

| App | Có danh mục tìm kiếm không | Katz xuất hiện khi nào |
| --- | --- | --- |
| **Claude Desktop** | Có — trang **Plugin** có ô tìm kiếm, nhưng chỉ tìm trong **marketplace đã thêm** + plugin đã cài | Sau khi thêm marketplace `Love-or-tire/Katz` (1 lần) → gõ `katz` là ra |
| **Claude Code** | Có — `/plugin` | `Add marketplace` cùng repo → `/plugin install katz@katz-marketplace` |
| **Cursor / Windsurf / VS Code / Cline / Zed / Antigravity** | Chỉ hiện **server đã cấu hình**, không có chợ plugin bên thứ ba | Đã cài sẵn bằng installer → hiện trong danh sách MCP |
| **ChatGPT Desktop** | Có "Apps/Connectors" nhưng chỉ nhận **MCP từ xa (HTTPS) + duyệt của OpenAI** | Sau khi bạn host `mcp-http.js` và gửi app để duyệt |

Nói gọn: **không app nào cho phép người ngoài tự nhét vào chợ của họ**. Cách nhanh nhất để "gõ là ra" ở Claude là **thêm marketplace của bạn** (repo này). Với ChatGPT phải **host + submit**.

## 2. Claude Desktop — thêm marketplace (1 lần) rồi gõ `katz`

Repo này đã có sẵn `.claude-plugin/marketplace.json` (id: `katz-marketplace`, plugin: `katz`).

1. Mở Claude → **Settings → Plugin** (trong ảnh của bạn là mục "Plugin" ở sidebar Settings).
2. Bấm dấu **…** (góc phải) → **Add marketplace** / **Manage marketplaces**.
3. Nhập một trong hai:
   - `Love-or-tire/Katz`
   - `https://github.com/Love-or-tire/Katz`
4. Gõ `katz` trong ô tìm kiếm → thấy thẻ **Katz — Của Love-or-tire** (icon) → **Install**.
5. Thoát hẳn Claude, mở lại.

Nếu bản Claude của bạn không có nút Add marketplace: dùng đường đã tự động hoá — `node bin/katz.js install` chép thẳng extension vào `Claude Extensions\katz` (đã làm, có icon + tên tác giả), hoặc **Settings → Extensions → Install from file → `katz.dxt`**.

## 3. Claude Code (CLI)

```bash
/plugin marketplace add Love-or-tire/Katz
/plugin install katz@katz-marketplace
```

## 4. ChatGPT Desktop / web — cần remote MCP + submit

ChatGPT chỉ nhận **MCP qua HTTPS**, nên dùng `mcp-http.js`:

```bash
# trên VPS hoặc máy có IP công khai
HOST=0.0.0.0 PORT=8787 node mcp-http.js
# đặt sau HTTPS (chọn 1)
cloudflared tunnel --url http://127.0.0.1:8787
# hoặc nginx + certbot trỏ domain → 127.0.0.1:8787
```

Kiểm tra: `curl https://<domain>/health` → `{"ok":true,"name":"katz",...}`

Sau đó (theo Apps SDK của OpenAI):
1. Tạo app, khai **MCP server URL** = `https://katz-mcp.onrender.com/mcp`.
2. Khai tool annotations + privacy policy + support URL (dùng các URL trong `package.json`).
3. Xác minh quyền sở hữu domain.
4. Gửi duyệt → khi được duyệt, người khác gõ `katz` trong ChatGPT là thấy.

Chưa duyệt xong thì người dùng vẫn thêm **Connector tùy chỉnh** trỏ `https://katz-mcp.onrender.com/mcp` (Developer mode) là dùng được ngay.

## 5. Cursor / Windsurf / VS Code / Cline / Zed / Antigravity

Các app này **không có chợ plugin**, chỉ có danh sách MCP server. Cài bằng:

```bash
node bin/katz.js install          # tự ghi cấu hình từng app
node bin/katz.js scan             # xem app nào có UI hiện danh sách
```

Rồi mở app → mục MCP → thấy `katz` (27 tool, bật/tắt nhóm bằng `node bin/katz.js panel`).

## 6. Tự kiểm tra sau khi thêm marketplace

```bash
curl -s https://raw.githubusercontent.com/Love-or-tire/Katz/main/.claude-plugin/marketplace.json | head -20
# phải thấy "name": "katz-marketplace" và plugin "katz"
```

---

Tác giả: **Love-or-tire** · https://github.com/Love-or-tire/Katz
