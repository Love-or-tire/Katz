# Cài Katz cho từng app — 1 dòng mỗi app

> Cùng một bộ luật + 19 tool. Chỗ nào "gõ tên là cài" được thì ghi rõ; chỗ nào phải 1 lệnh thì đưa lệnh.

## 1. Bảng nhanh

| App | Cách cài | Gõ tên được chưa |
| --- | --- | --- |
| **Claude Desktop** | Settings → Plugin → **Add marketplace** → `Love-or-tire/Katz` → gõ `katz` → Install | ✅ có (sau khi thêm marketplace 1 lần) |
| **Claude Code** | `/plugin marketplace add Love-or-tire/Katz` → `/plugin install katz@katz-marketplace` | ✅ |
| **ChatGPT Desktop (app Codex)** | đã tự ghi `~/.codex/config.toml` → mục `[mcp_servers.katz]` | ✅ tự có sau khi cài |
| **ChatGPT web / Apps** | phải host `mcp-http.js` rồi thêm Connector `https://katz-mcp.onrender.com/mcp`; vào chợ công khai thì gửi duyệt | 🟡 cần domain HTTPS |
| **Google Antigravity** | đã tự ghi `~/.gemini/config/mcp_config.json` (hoặc copy `.antigravity-plugin/` vào thư mục plugin của nó) | ✅ tự có |
| **Gemini CLI** | `gemini extensions install https://github.com/Love-or-tire/Katz` (repo có `gemini-extension.json`) | ✅ 1 lệnh |
| **Gemini web (Gems)** | dán `katz.prompt.md` vào Gems → Instructions (Google chưa mở MCP cho Gemini web) | 🟡 chỉ dẫn |
| **DeepSeek Harness (Katz)** | plugin đã cài: `- insert: id: katz` trong `cordis.patch.yml` | ✅ |
| **DeepSeek app/web** | dán `katz.prompt.md` (DeepSeek chưa có chợ MCP) | 🟡 chỉ dẫn |
| **Cursor** | `node bin/katz.js install --targets cursor` → Settings → MCP | ✅ tự có |
| **Windsurf** | `node bin/katz.js install --targets windsurf` | ✅ |
| **VS Code (Copilot)** | `node bin/katz.js install --targets vscode` → Copilot → MCP | ✅ |
| **Cline** | `node bin/katz.js install --targets cline` | ✅ |
| **Zed** | `node bin/katz.js install --targets zed` | ✅ |
| **Continue** | `node bin/katz.js install --targets continue` | ✅ |
| **LM Studio / Ollama** | không cần cài — thêm làm provider hội đồng (`katz.config.json` → providers) | — |
| **MCP Registry** (VS Code, Cursor bản mới…) | `npm publish` + `npx mcp-publisher publish` → gõ `katz` | 🟡 sau khi publish |

## 2. Ba lệnh mở khoá toàn bộ

```bash
# (a) đưa lên npm để registry trỏ vào được
npm login && npm publish --access public

# (b) đưa vào MCP Registry chính thức → app nào đọc registry cũng gõ "katz" là thấy
npx -y mcp-publisher login github
npx -y mcp-publisher publish        # đọc server.json (io.github.Love-or-tire/katz)

# (c) host bản HTTP cho ChatGPT web / Claude web connector
docker build -t katz . && docker run -d -p 8787:8787 --name katz katz
#   rồi đặt sau HTTPS: cloudflared tunnel --url http://127.0.0.1:8787  (hoặc nginx + certbot)
curl https://<domain>/health        # {"ok":true,...,"tools":17}
```

## 2b. Deploy HTTPS 1 click (cho ChatGPT web / Claude web connector)

| Nền tảng | Cách | Kết quả |
| --- | --- | --- |
| **Render** | New → **Blueprint** → chọn repo `Love-or-tire/Katz` (đã có `render.yaml`) | `https://katz-mcp.onrender.com/mcp` |
| **Fly.io** | `fly launch --no-deploy` → `fly deploy` (đã có `fly.toml`) | `https://katz-mcp.fly.dev/mcp` |
| **VPS** | `docker build -t katz . && docker run -d -p 8787:8787 katz` + nginx/certbot | `https://katz-mcp.onrender.com/mcp` |
| **Máy nhà** | `HOST=0.0.0.0 PORT=8787 node mcp-http.js` + `cloudflared tunnel --url http://127.0.0.1:8787` | `https://<random>.trycloudflare.com/mcp` |

Kiểm: `curl https://<domain>/health` → `{"ok":true,"name":"katz","tools":17}`

Rồi:
- **ChatGPT** → Settings → Connectors → Add → dán `https://katz-mcp.onrender.com/mcp`.
- **Claude web** → Settings → Connectors → Add custom connector → cùng URL.
- Muốn vào chợ công khai: gửi duyệt Apps SDK (OpenAI) / Connectors Directory (Anthropic) với URL trên + `PRIVACY.md` + icon.
## 3. Cài tất cả app trên máy bằng 1 lệnh

```powershell
irm https://raw.githubusercontent.com/Love-or-tire/Katz/main/install.ps1 | iex   # Windows: mở bảng tích chọn
```
```bash
curl -fsSL https://raw.githubusercontent.com/Love-or-tire/Katz/main/install.sh | sh   # macOS/Linux
```

Sau khi cài: `node bin/katz.js panel` → http://127.0.0.1:7801 để bật/tắt 8 nhóm chức năng cho **mọi app cùng lúc**.

## 4. Gemini CLI — chi tiết

```bash
gemini extensions install https://github.com/Love-or-tire/Katz
gemini extensions list          # thấy "katz"
```
Manifest: `gemini-extension.json` (dùng `${extensionPath}` trỏ `mcp.js`, kèm `katz.prompt.md` làm context).

## 5. Antigravity — chi tiết

- Cách 1 (đã tự động): installer ghi `~/.gemini/config/mcp_config.json` → mở Antigravity → MCP → thấy `katz`.
- Cách 2 (dạng plugin): copy thư mục `.antigravity-plugin/` vào thư mục plugin của Antigravity, kèm `mcp.js`, `lib/`, `knowledge/` cùng cấp.

## 6. DeepSeek

- **Harness (Katz)**: plugin `katz-mcp` — đã có trong profile, Settings → Katz.
- **App/web DeepSeek**: chưa có cơ chế MCP/plugin cho bên thứ ba, nên dùng `katz.prompt.md` (bộ luật đầy đủ) hoặc bản nén `docs/katz.prompt.compact.md` nếu giới hạn ký tự.

---

Tác giả: **Love-or-tire** · https://github.com/Love-or-tire/Katz
