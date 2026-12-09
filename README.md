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
  Tác giả: <strong>Love-or-tire</strong> · <a href="https://github.com/Love-or-tire/Cerberus">https://github.com/Love-or-tire/Cerberus</a> · MIT License
</p>
