# DETAIL — cơ chế bên trong

## 1. Vì sao prompt chia 3 section

`ctx.systemPrompt.section()` nhận `text` là chuỗi **hoặc hàm**; truyền hàm để mỗi lượt đọc lại cấu hình đang có hiệu lực. Ba mốc order 6000/6010/6020 đặt sau guidance của harness và trước `personaSuffix` (10200), nên vai Katz thắng persona mặc định mà không đè định danh harness.

`interpolate: false` để nội dung chứa `{{...}}` không bị render thành biến (prompt có placeholder kiểu `[GIẢ ĐỊNH]`, không phải `{{}}`, nhưng tắt cho chắc).

## 2. Điểm "giống người" tính thế nào

- Bắt đầu 100. Mỗi rule khớp bị trừ `weight × min(số_lần, 3)`; rule từ chối chỉ trừ một lần nhưng bị coi là **hard fail** (verdict = `fail`, không cần đếm điểm).
- 7 nhóm: `openers` (mở bài bối cảnh), `puffery` (tự khen rỗng), `hedges` (rào đón), `connectives` (cặp nối), `meta` (câu kết xã giao), `refusals` (từ chối), `fabrication` (bịa số liệu).
- Nhịp câu: độ lệch chuẩn độ dài câu < 3.2 khi có ≥ 6 câu → `rh-uniform` (văn AI hay đều nhịp). Gạch dài > 3/1000 ký tự, in đậm > 12/1000, bullet > 75% dòng → trừ điểm riêng.
- Cấu trúc: thiếu sản phẩm (−25), mở đầu xã giao (−10), kết bằng câu phủ định (−9), nhắc lại câu hỏi (−6), placeholder quá nhiều (−4).
- `verdict`: có hard fail → `fail`; điểm ≥ ngưỡng → `pass`; còn lại `revise`.

Mọi trọng số nằm trong `knowledge/ai-tells.vi.json` — sửa file là đổi hành vi, không cần build.

## 3. Chống đạo văn

Chuẩn hoá (bỏ dấu tiếng Việt, hạ chữ thường, bỏ dấu câu) → cắt cửa sổ 5 token → so tập shingle.

- **Jaccard** = giao/hợp: đối xứng, phù hợp hai văn bản cùng cỡ.
- **Containment** = giao/số shingle của bài mới: bài mới ngắn chép từ nguồn dài vẫn bị bắt. Đây là chỉ số quyết định `verdict`.
- `spans`: mở rộng từ shingle trùng sang phải cho tới khi lệch token → in ra đoạn trùng dài nhất để người dùng thấy chỗ cần viết lại.

Kho nguồn: 500 mẩu gần nhất trong `learn.jsonl` + mọi `.txt/.md` trong `<memoryDir>/corpus/` + `references` truyền qua tool.

## 4. Thang leo thang

Mỗi vòng: chấm 2 cổng → gom `failures` → lọc bỏ biến đã thử → chọn biến **hạng thấp nhất chưa thử** → ghi lịch sử vào `<memoryDir>/escalations.json` theo `key`.

| Hạng | Bản chất | Ví dụ biến |
| --- | --- | --- |
| 1 | Sửa cục bộ trong bài | từ chối, thiếu sản phẩm, mở bài, nhịp, gạch dài |
| 2 | Đổi chiến lược | bỏ dữ kiện không nguồn, đổi cấu trúc đoạn trùng, cắt câu chung chung |
| 3 | Đổi khung | đổi hẳn định dạng, đổi giả định nền |

Không còn biến chưa thử → nhảy hạng theo `1 + floor(round/2)`. Chạm `escalationRounds` → `verdict: give-best` + danh sách `failedChecks` để giao bản gần nhất kèm cách kiểm. Đây là "fail hai lần cùng chỗ thì đổi chiến lược, không đổi tham số".

## 5. Sổ học và đám mây

Bản ghi: `{ id (sha256 16 ký tự), ts, kind, industry, outcome, prompt, answer, text, redactions, meta }`.

Trước khi ghi/đẩy, `redact()` che: email, số điện thoại VN, số 9/12 chữ số (giấy tờ), chuỗi 13–19 số (thẻ), token (`sk-`, `ghp_`, `xox*`), hex ≥ 32, URL có credential. Sau đó `compress()` giữ 70% đầu + 30% cuối, chèn `[... N ký tự đã lược ...]`.

Đám mây: `POST cloudEndpoint` body `{ source: "katz-mcp", batch: [...] }`, header `Authorization: Bearer <token>`, `X-Katz-Author`, `X-Katz-Version`. Thành công thì cắt hàng đợi; lỗi thì giữ nguyên `queue.jsonl`. Có timer 120 s đẩy lại. Chế độ `local` không bao giờ gọi mạng.

## 6. Ranh giới đã cố ý đặt

- Không import `@deepseek-ai/Katz-tools`: tool definition viết thuần `{ name, description, parameters (JSON Schema), output: { schema, render }, execute }` để plugin nạp được cả khi package đó không có `lib/` trong bản đóng gói.
- Route kiểm `Origin` giống `Katz-session-delete`; body giới hạn 512 KB; chỉ nhận `GET`/`POST`.
- `cloudToken` khi đã lưu chỉ trả về `***`; gửi lại `***` thì không ghi đè.
- Toàn bộ dữ liệu nằm trong `%USERPROFILE%\.Katz\katz\` (cấu hình) và `~/Downloads/AI` (sổ học).

---

Tác giả: **Love-or-tire** (Katz) · GitHub: <https://github.com/Love-or-tire>
