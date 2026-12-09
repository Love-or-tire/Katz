# Cài Katz — 1 lần bấm, không cần biết gì

Katz là **bộ luật + 19 tool** cho AI của bạn (Claude Desktop, Cursor, Windsurf, VS Code, Cline, Zed, Continue, ChatGPT, Gemini…).
Cài xong, AI của bạn tự biết 50 nghề, 64 phần mềm, 39 quy trình đọc kết quả (X-quang, CT, ECG, bản vẽ, log…).

---

## Bước 1 — Cài Node.js (nếu máy chưa có)

Vào **https://nodejs.org/en/download** → tải bản **LTS** → bấm Next liên tục đến khi xong.
(Bỏ qua bước này nếu máy đã có Node.js.)

## Bước 2 — Dán 1 dòng lệnh theo máy của bạn

| Máy | Mở cái gì | Dán dòng này rồi Enter |
| --- | --- | --- |
| **Windows** | Bấm `Start` → gõ `powershell` → Enter | `irm https://raw.githubusercontent.com/Love-or-tire/Katz/main/install.ps1 \| iex` |
| **macOS** | Mở `Terminal` (Cmd+Space → "Terminal") | `curl -fsSL https://raw.githubusercontent.com/Love-or-tire/Katz/main/install.sh \| sh` |
| **Linux** | Mở `Terminal` | `curl -fsSL https://raw.githubusercontent.com/Love-or-tire/Katz/main/install.sh \| sh` |

Script tự làm hết: tìm app AI trên máy → thêm Katz vào app đó (có backup cấu hình cũ) → tạo sẵn plugin Claude ra Desktop.

## Bước 3 — Thoát hẳn app AI rồi mở lại

- **Claude Desktop**: `Settings → Extensions → Install from file` → chọn `Katz-plugin.zip` **ở Desktop** → bật.
- **Cursor / Windsurf / VS Code / Cline / Zed**: mở app → mục MCP → thấy `katz` (19 tool).
- **ChatGPT / Gemini Desktop**: dán `katz.prompt.md` vào Custom instructions / Gems (script đã in đường dẫn).

Kiểm tra: gõ trong chat *"gọi katz_status"* → trả về `host: "mcp-stdio"`.

---

## Nếu có gì sai

| Hiện tượng | Làm gì |
| --- | --- |
| `Chua co Node.js` | Cài Node LTS ở Bước 1, đóng cửa sổ, chạy lại dòng lệnh |
| Không thấy app nào được cài | Chạy lại dòng lệnh — script tự dò mọi app đã cài |
| Claude không thấy plugin | Cài `Katz-plugin.zip` trên Desktop qua `Settings → Extensions`; nếu vẫn lỗi, dùng `Settings → Developer → Edit Config` (script đã ghi `mcpServers.katz` vào đúng file) |
| Muốn gỡ | Windows: `irm ...install.ps1 | iex; install.ps1 -Uninstall` — hoặc chạy `install.ps1 -Uninstall`; macOS/Linux: `curl ... | sh -s -- --uninstall` |
| Muốn kiểm tra | `node ~/Katz/bin/katz.js doctor` (mac/Linux) · `node $env:USERPROFILE\Katz\bin\katz.js doctor` (Windows) |

## Cài tay (nếu không muốn chạy script)

```bash
git clone https://github.com/Love-or-tire/Katz.git
cd Katz
node bin/katz.js install
```

## Bản có giao diện (Windows)

Tải repo → nhấp đôi `installer\Katz-Setup.cmd` → cửa sổ hiện danh sách app, tích rồi bấm **Cài cho mục đã chọn**.

---

Tác giả: **Love-or-tire** · GitHub: <https://github.com/Love-or-tire/Katz>
