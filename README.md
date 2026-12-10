# Cerberus Katz

Bộ công cụ xác định, kiểm chứng được cho mọi AI: dàn ý, trích dẫn (không bịa trường thiếu), thống kê mô tả, bảng, lịch có phụ thuộc, checklist nghiệm thu, đọc tài liệu/kết quả kỹ thuật theo quy trình, và 23 cổng tài liệu chính thống của Việt Nam. Giấy phép MIT.

## Hai bản

| | `marketplace` (nộp lên Claude / ChatGPT / Antigravity) | `full` (nhánh `main`, tự dùng) |
| --- | --- | --- |
| Số tool | 24, tất cả khai báo `readOnlyHint`/`destructiveHint`/`openWorldHint` | 35 |
| Ghi file / khóa API / đồng bộ đám mây | Không | Tuỳ chọn, tắt mặc định |
| Redteam, kiểm văn phong chống bộ dò AI, hội đồng đa mô hình | Không có trong gói | Có, theo công tắc |

Chọn bản bằng biến môi trường `KATZ_PROFILE` (`marketplace` | mặc định `full`). Bản marketplace khóa cứng danh sách tool; không bật thêm được bằng cấu hình.

## Cài đặt bằng một lệnh

Cần Node.js 18 trở lên. Chạy đúng lệnh cho hệ điều hành của bạn:

**macOS / Linux**
```
curl -fsSL https://raw.githubusercontent.com/Love-or-tire/cerberus/main/install.sh | bash
```

**Windows (PowerShell)**
```
irm https://raw.githubusercontent.com/Love-or-tire/cerberus/main/install.ps1 | iex
```

Trình cài tải mã vào `~/.cerberus`, rồi ghi một mục `katz` vào cấu hình MCP của các app AI đã có trên máy (Claude Desktop, Cursor, Windsurf, VS Code, Cline, Zed, Continue, Antigravity, Codex/ChatGPT desktop). Nó sao lưu file cũ trước khi ghi và không sửa mục khác.

| Ứng dụng | Cách hoạt động |
| --- | --- |
| Claude Desktop, Claude Code, Cursor, Windsurf, VS Code, Cline, Zed, Continue, Antigravity, Codex | Tự cài qua MCP cục bộ (stdio). Khởi động lại app sau khi cài. |
| ChatGPT | Ứng dụng ChatGPT trên máy không nạp MCP cục bộ. Dán `~/.cerberus/prompts/chatgpt-custom-instructions.txt` vào Settings → Personalization → Custom instructions. Để dùng đủ công cụ trong ChatGPT, cần một máy chủ HTTPS (xem bên dưới). |
| DeepSeek | Chat DeepSeek không nạp MCP cục bộ. Dùng `~/.cerberus/prompts/deepseek-system-prompt.txt` làm system prompt khi gọi API. |
| Gemini (Gems) | Dán bộ luật vào Gems → Instructions. |

**“File dán tay” là gì?** Đó là file văn bản (`~/.cerberus/prompts/*.txt`) chứa bộ luật Katz. Một số app AI không đọc được công cụ MCP trên máy, nên bạn mở file, copy toàn bộ nội dung và dán vào phần hướng dẫn tuỳ chỉnh của app: ChatGPT (Custom instructions), Gemini (Gems → Instructions), DeepSeek (system prompt khi gọi API). Khi đó app chỉ có luật, không có công cụ tính toán.

Tuỳ chọn:
```
curl -fsSL .../install.sh | bash -s -- --targets claude-desktop,cursor   # chỉ một số app
curl -fsSL .../install.sh | bash -s -- --dry-run                         # xem trước, không ghi
curl -fsSL .../install.sh | bash -s -- --uninstall                       # gỡ sạch
```
Gỡ hoàn toàn: chạy `--uninstall`, rồi xoá thư mục `~/.cerberus`.

**Ghi chú về bảo mật:** lệnh `curl | bash` chạy mã từ mạng. Nếu muốn kiểm tra trước, tải `install.sh` về, đọc, rồi chạy. Đặt `--ref <tag>` để ghim một phiên bản cụ thể thay vì `main`.

**ChatGPT với công cụ đầy đủ:** ChatGPT chỉ kết nối tới máy chủ HTTPS công khai. Chạy `mcp-http.js` trên máy chủ của bạn (có `Dockerfile` và `render.yaml`), đặt `KATZ_PROFILE=marketplace`, rồi trong ChatGPT (Developer mode) thêm URL `https://<host>/mcp`.

## Dùng nhanh

```
node mcp.js            # MCP qua stdio
node mcp-http.js       # MCP qua HTTP (/mcp, /health, /privacy, /terms, /support)
npm test
npm run build:marketplace && npm run validate:marketplace
```

Biến môi trường chính: `KATZ_PROFILE`, `KATZ_DATA_DIR`, `KATZ_SWITCHES` (công tắc nhóm tool), `KATZ_RATE_LIMIT`, `KATZ_TRUST_PROXY`, `KATZ_CORS_ORIGINS`, `OPENAI_APPS_CHALLENGE`.

## Minh bạch dữ liệu

- Bản marketplace chỉ ra mạng ở `katz_source refresh` (GET tới các cổng công khai trong `knowledge/official-sources.json`); văn bản của bạn không bị gửi đi.
- Không telemetry, không khóa API, không đồng bộ đám mây. Chi tiết: [PRIVACY.md](PRIVACY.md), [TERMS.md](TERMS.md), [SUPPORT.md](SUPPORT.md).
- Nội dung đọc kết quả (y tế, pháp lý, tài chính) chỉ mang tính giáo dục; không chẩn đoán, không thay chuyên gia có giấy phép.

## Nộp lên các chợ

Xem [docs/SUBMIT.md](docs/SUBMIT.md).

<!-- INVENTORY:START (sinh tự động bởi node test/gen-inventory.mjs — đừng sửa tay) -->
## Danh mục tri thức đi kèm

| Nhóm | Số lượng | Nguồn |
| --- | --- | --- |
| Khung ngành nghề (canvas) | **16 nhóm · 50 nghề** | `knowledge/canvases.json` |
| Bộ công cụ ngành | **47 công thức · 80 mục checklist** | `knowledge/toolkits.json` |
| Năng lực phần mềm | **21 lĩnh vực · 64 phần mềm** | `knowledge/competence.json` |
| Quy trình đọc kết quả | **39 quy trình · 238 bước** | `knowledge/competence.json` |
| Kho tài liệu chính thống | **23 cổng thông tin** | `knowledge/official-sources.json` |
| Bộ dò văn AI | **31 luật** (7 nhóm + bảng thay thế) | `knowledge/ai-tells.vi.json` |

### Ngành nghề → nhóm khung

| Nhóm | Nghề |
| --- | --- |
| Phần mềm / dữ liệu | Lập trình viên · Kỹ sư Trí tuệ nhân tạo · Kỹ sư dữ liệu · Chuyên viên an ninh mạng · Quản trị viên hệ thống |
| Y tế / sức khoẻ | Bác sĩ đa khoa · Dược sĩ · Điều dưỡng viên · Bác sĩ nha khoa · Chuyên viên tâm lý · Kỹ thuật viên xét nghiệm · Bác sĩ đa khoa (tư vấn cộng đồng) |
| Giáo dục / đào tạo | Giảng viên đại học · Giáo viên phổ thông · Giáo viên mầm non · Chuyên viên đào tạo |
| Tài chính / kế toán | Chuyên viên tài chính · Kế toán - Kiểm toán |
| Marketing / bán hàng | Chuyên viên Marketing · Nhân viên kinh doanh |
| Xây dựng / kỹ thuật | Kỹ sư xây dựng · Kiến trúc sư · Kỹ sư cơ khí · Kỹ sư điện - điện tử · Kỹ sư hóa học · Kỹ sư môi trường · Thợ điện - Kỹ thuật viên bảo trì · Thợ cơ khí - Hàn · Kiến trúc sư (nội thất) |
| Thiết kế / UX | Nhà thiết kế đồ họa |
| Pháp lý | Luật sư · Thẩm phán - Kiểm sát viên · Công chứng viên |
| Hành chính / thủ tục | Cán bộ công chức · Chuyên viên hành chính |
| Truyền thông / sáng tạo | Nhà báo - Phóng viên · Biên tập viên · Đạo diễn - Quay phim · Nhạc sĩ - Ca sĩ |
| Du lịch / khách sạn / F&B | Hướng dẫn viên du lịch · Quản lý khách sạn - Nhà hàng · Đầu bếp chuyên nghiệp |
| Vận tải / hàng không | Phi công - Tiếp viên hàng không · Tài xế vận tải |
| Nông nghiệp / thực phẩm | Kỹ sư nông nghiệp |
| Khoa học / nghiên cứu | Nhà nghiên cứu khoa học |
| Nhân sự / quản lý dự án | Chuyên viên nhân sự · Quản lý dự án |
| Chuỗi cung ứng / xuất nhập khẩu | Chuyên viên chuỗi cung ứng · Chuyên viên xuất nhập khẩu |

### Phần mềm chuyên ngành (biết đọc gì trên màn hình)

| Lĩnh vực | Phần mềm | Quy trình đọc |
| --- | --- | --- |
| Chẩn đoán hình ảnh | PACS viewer · HIS/RIS · Máy xét nghiệm + LIS | xray-chest, xray-bone, ct-basic, mri-basic, ultrasound, ecg |
| Thiết kế / đồ hoạ | Figma · Photoshop / Lightroom · Illustrator / InDesign | photo-edit, print-artwork |
| Dựng phim / âm thanh | Premiere Pro / DaVinci Resolve · After Effects · Audition / Audacity | video-timeline, audio-mix |
| CAD / kỹ thuật | AutoCAD · Revit / ArchiCAD · ETABS / SAP2000 · SolidWorks / Inventor · TIA Portal / PLC & Proteus / Altium | cad-drawing, pcb-schematic |
| Dữ liệu / văn phòng | Excel / Google Sheets · Power BI / Tableau · SPSS / RStudio / Jupyter · SQL client | spreadsheet-model, dashboard |
| ERP / kế toán | MISA / Fast / Bravo · SAP FI/CO, Odoo, 1C | financial-statements |
| GIS / trắc địa | ArcGIS / QGIS · Máy toàn đạc / GNSS + phần mềm xử lý | map-layer |
| An ninh mạng | Burp Suite / Caido · Wireshark / tcpdump · nmap / nuclei / ffuf · Ghidra / x64dbg / Frida | log-trace, http-exchange |
| Hành chính / văn bản | Hệ thống văn bản điều hành / dịch vụ công · Ký số + lưu trữ | official-letter |
| Nghiên cứu | Zotero / Mendeley · OSF / tiền đăng ký | research-paper |
| Sản xuất / nhà máy | MES · SCADA / HMI · Máy CNC + phần mềm CAM · Máy đo 3 chiều CMM + SPC | qc-report, plc-ladder, scada-alarm |
| Năng lượng / môi trường | ETAP / PSS/E · PVsyst / phần mềm thiết kế PV · Quan trắc môi trường + AERMOD/ENVI | energy-bill, env-monitoring |
| Vận tải / logistics | TMS · WMS · Telematics / giám sát hành trình | inventory-report, route-sheet |
| Khách sạn / F&B | PMS · POS nhà hàng + quản lý kho F&B · HACCP log + nhiệt kế thực phẩm | haccp-log, pms-report |
| Giáo dục / vận hành đào tạo | LMS · SIS · Authoring | lms-report, exam-matrix |
| Tài chính / ngân hàng | Core banking · Hệ thống AML / phòng chống rửa tiền · Bloomberg / Refinitiv + Excel add-in | aml-alert |
| Nhân sự / tiền lương | HRIS · Phần mềm tính lương + BHXH điện tử · ATS | payroll-check, hr-funnel |
| Phát sóng / sự kiện | OBS / vMix / ATEM switcher · Pro Tools / Nuendo · FFmpeg | signal-chain, broadcast-log |
| Hành nghề luật / hồ sơ vụ việc | Phần mềm quản lý hồ sơ vụ việc · Tra cứu văn bản/ án lệ · Ký số + OCR hồ sơ | case-file |
| Dịch vụ công / hành chính số | Cổng dịch vụ công + VNeID · Hệ thống quản lý văn bản điều hành · GIS hành chính / bản đồ địa chính | land-record |
| Phòng thí nghiệm / chất lượng | LIMS · SPC / biểu đồ kiểm soát · Thiết bị hiệu chuẩn + ISO/IEC 17025 | qc-report, env-monitoring |

### Quy trình đọc kết quả

| id | Đọc gì | Bước | Cờ đỏ |
| --- | --- | --- | --- |
| `xray-chest` | Đọc X-quang ngực (phổi, tim, màng phổi) | 8 | 5 |
| `xray-bone` | Đọc X-quang xương khớp | 6 | 3 |
| `ct-basic` | Đọc CT | 6 | 4 |
| `mri-basic` | Đọc MRI | 6 | 3 |
| `ultrasound` | Đọc siêu âm | 6 | 3 |
| `ecg` | Đọc ECG (điện tâm đồ) 12 chuyển đạo | 7 | 4 |
| `lab-panel` | Đọc bảng xét nghiệm | 7 | 5 |
| `cad-drawing` | Đọc bản vẽ kỹ thuật | 7 | 3 |
| `spreadsheet-model` | Đọc mô hình bảng tính | 6 | 3 |
| `video-timeline` | Đọc timeline dựng phim | 6 | 3 |
| `log-trace` | Đọc log hệ thống | 6 | 3 |
| `http-exchange` | Đọc một cặp request/response | 5 | 3 |
| `financial-statements` | Đọc báo cáo tài chính | 6 | 3 |
| `photo-edit` | Đọc và chỉnh ảnh | 6 | 3 |
| `audio-mix` | Đọc bản trộn âm thanh | 6 | 3 |
| `pcb-schematic` | Đọc sơ đồ nguyên lý / PCB | 6 | 3 |
| `dashboard` | Đọc dashboard phân tích | 6 | 3 |
| `map-layer` | Đọc lớp bản đồ | 6 | 3 |
| `official-letter` | Đọc văn bản hành chính | 6 | 3 |
| `research-paper` | Đọc bài báo khoa học | 6 | 3 |
| `print-artwork` | Đọc file in | 6 | 3 |
| `qc-report` | Đọc báo cáo kiểm chất lượng (CMM/ đo lường) | 6 | 3 |
| `plc-ladder` | Đọc chương trình PLC (ladder/FBD) | 6 | 3 |
| `scada-alarm` | Đọc alarm và trend SCADA | 6 | 3 |
| `energy-bill` | Đọc hoá đơn điện | 6 | 3 |
| `env-monitoring` | Đọc kết quả quan trắc môi trường | 6 | 3 |
| `inventory-report` | Đọc báo cáo tồn kho | 6 | 3 |
| `route-sheet` | Đọc lệnh điều vận/ route sheet | 6 | 3 |
| `haccp-log` | Đọc log HACCP | 6 | 3 |
| `pms-report` | Đọc báo cáo khách sạn (PMS) | 6 | 3 |
| `lms-report` | Đọc báo cáo LMS | 6 | 3 |
| `exam-matrix` | Đọc ma trận đề/ ngân hàng câu hỏi | 6 | 3 |
| `aml-alert` | Đọc cảnh báo AML | 6 | 3 |
| `payroll-check` | Kiểm bảng lương | 6 | 3 |
| `hr-funnel` | Đọc phễu tuyển dụng | 6 | 3 |
| `signal-chain` | Đọc chuỗi tín hiệu phát sóng | 6 | 3 |
| `broadcast-log` | Đọc log phát sóng | 6 | 3 |
| `case-file` | Đọc hồ sơ vụ việc | 6 | 3 |
| `land-record` | Đọc hồ sơ địa chính | 6 | 3 |

### Cổng thông tin chính thống

Cơ sở dữ liệu quốc gia về pháp luật (Bộ Tư pháp) · Văn bản quy phạm pháp luật — Cổng Chính phủ · Công báo nước CHXHCN Việt Nam · Cổng thông tin điện tử Chính phủ · Bộ Tư pháp · Viện Tiêu chuẩn Chất lượng Việt Nam (STAMEQ) — TCVN · Bộ Giáo dục và Đào tạo · Tra cứu văn bằng, chứng chỉ — Bộ GD&ĐT · Bộ Y tế · Cục Quản lý Dược — Bộ Y tế · Bộ Tài chính · Cục Thuế — chính sách thuế và tra cứu · Tổng cục Hải quan · Ngân hàng Nhà nước Việt Nam · Tổng cục Thống kê · Bộ Lao động — Thương binh và Xã hội · Bộ Xây dựng · Bộ Công Thương · Bộ Nông nghiệp và Phát triển nông thôn · Bộ Nông nghiệp và Môi trường (hợp nhất 2025) · Bộ Kế hoạch và Đầu tư · Cổng thông tin quốc gia về đăng ký doanh nghiệp · Bộ Khoa học và Công nghệ

<!-- INVENTORY:END -->

---

<p align="center">
  Tác giả: <strong>Love-or-tire</strong> · <a href="https://github.com/Love-or-tire/cerberus">https://github.com/Love-or-tire/cerberus</a> · MIT License
</p>
