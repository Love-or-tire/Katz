# Chính sách quyền riêng tư — Katz

- Katz chạy **cục bộ** (stdio) hoặc trên máy chủ của người triển khai (HTTP). Tác giả không thu thập dữ liệu người dùng.
- Mặc định mọi dữ liệu nằm trên máy người dùng: `~/.Katz/katz/` (cấu hình), `~/Downloads/AI/` (sổ học, kho tài liệu), `katz.config.json` (công tắc).
- Chế độ `learning: cloud` chỉ gửi dữ liệu khi người dùng tự cấu hình `cloudEndpoint`; trước khi gửi, email/số điện thoại/số giấy tờ/token/URL có credential được **lọc bỏ** và văn bản được nén.
- Khi dùng `katz_council`/`katz_ask`, nội dung câu hỏi được gửi tới nhà cung cấp AI mà người dùng tự khai báo (API key của họ).
- Kho tài liệu chính thống chỉ tải trang công khai của cổng thông tin, không đăng nhập, không thu thập dữ liệu cá nhân.
- Xoá dữ liệu: xoá `~/.Katz/katz/`, `~/Downloads/AI/`, `katz.config.json`, và gỡ extension/plugin khỏi app.

Liên hệ: https://github.com/Love-or-tire/Katz/issues