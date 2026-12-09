# Cài Katz cho mọi AI desktop

Katz có hai nửa: **bộ luật** (prompt, dùng được ở đâu cũng được) và **MCP server** (`mcp.js`, cung cấp 17 tool: canvas, toolkit, apply, read, audit, deai, claims, plagiarism, escalate, brief, source, learn, recall, council, export, status, rt). Client nào đọc MCP thì có tool; client nào không đọc thì dán bộ luật.

## 1. Ba lệnh

```bash
node bin/katz.js doctor      # xem máy có client nào + trạng thái từng cái
node bin/katz.js install     # cài cho mọi client phát hiện được (có backup, idempotent)
node bin/katz.js prompt --target chatgpt   # xuất bộ luật cho client chỉ nhận chỉ dẫn
```

Tuỳ chọn: `--targets claude-desktop,cursor`, `--dry-run`, `katz uninstall`, `katz targets`, `katz serve` (chạy MCP server bằng tay).

## 2. Client nào được cài tự động

| Client | File cấu hình | Khoá ghi vào |
| --- | --- | --- |
| Claude Desktop | `%APPDATA%\Claude\claude_desktop_config.json` (mac: `~/Library/Application Support/Claude/…`) | `mcpServers.katz` |
| Cursor | `~/.cursor/mcp.json` | `mcpServers.katz` |
| Windsurf | `~/.codeium/windsurf/mcp_config.json` | `mcpServers.katz` |
| VS Code (Copilot Chat) | `%APPDATA%\Code\User\mcp.json` | `servers.katz` (`type: stdio`) |
| Cline | `%APPDATA%\Code\User\globalStorage\saoudrizwan.claude-dev\settings\cline_mcp_settings.json` | `mcpServers.katz` |
| Zed | `%APPDATA%\Zed\settings.json` / `~/.config/zed/settings.json` | `context_servers.katz` |
| Continue | `~/.continue/config.json` | `mcpServers.katz` |

Nguyên tắc an toàn: chỉ **thêm** một khoá `katz`, không sửa mục khác, mỗi lần ghi đều tạo bản sao `*.katz-backup-<thời gian>`, chạy lại chỉ cập nhật nếu đường dẫn `node`/`mcp.js` đổi.

## 3. Client không có MCP cục bộ

| Client | Cách dùng |
| --- | --- |
| ChatGPT Desktop | Settings → Personalization → Custom instructions → dán `docs`/`export/katz.chatgpt-instructions.txt` |
| Gemini Desktop | Gems → Instructions → dán bản đầy đủ (`katz.prompt.md`) |
| Copilot (web) | Custom instructions, dán bản nén nếu giới hạn ký tự |
| LM Studio / Ollama | Không cài gì: thêm làm provider hội đồng — `http://127.0.0.1:1234/v1` hoặc `http://127.0.0.1:11434/v1`, apiKey bất kỳ |

## 4. Cài bằng tay (khi client không nằm trong danh mục)

Thêm đoạn sau vào cấu hình MCP của client, thay đường dẫn bằng đường dẫn tuyệt đối trên máy bạn:

```json
{
  "mcpServers": {
    "katz": {
      "command": "C:\\Program Files\\nodejs\\node.exe",
      "args": ["C:\\AI\\workspace\\projects\\dsh-katz\\mcp.js"],
      "env": {}
    }
  }
}
```

`env` có thể thêm `KATZ_CONFIG` (đường dẫn tới `config.json` riêng) và `DSH_HOME` (thư mục dữ liệu).

## 5. Kiểm tra sau khi cài

```bash
node bin/katz.js doctor        # cột trạng thái: installed / present / manual / not-installed
```

Trong client: mở danh sách MCP/tool và gọi `katz_status` — phải thấy `host: "mcp-stdio"` và `version`. Nếu client báo không thấy server: thoát hẳn ứng dụng rồi mở lại (nhiều app chỉ đọc cấu hình lúc khởi động), và kiểm đường dẫn `node` có tồn tại.

## 6. Danh mục dữ liệu dùng chung

MCP server và plugin DSH dùng **cùng** thư mục dữ liệu: `~/.dsh/katz/` (cấu hình) và `~/Downloads/AI/` (sổ học, kho tài liệu, biên bản). Nên bật cùng một nơi là mọi client thấy chung tri thức.

---

Tác giả: **Love-or-tire** (Katz) · GitHub: <https://github.com/Love-or-tire>
