<p align="center">
  <img src="./icon.png" alt="Cerberus" width="120" height="120" />
</p>

<h1 align="center">Cerberus <code>v3.4.0</code></h1>

<p align="center">
  MCP server đa ngành (27 tool) cho Claude, Cursor, VS Code, ChatGPT và Gemini.<br />
  Cung cấp quy trình nghiệp vụ, công cụ tính toán xác định, tra cứu học thuật có trích dẫn và bộ kiểm duyệt văn phong.
</p>

---

## Điểm khác biệt

Thay vì để AI từ chối trả lời, trả lời theo cảm tính hoặc tự bịa số liệu, Cerberus gắn thêm một lớp công cụ và quy chuẩn làm việc thực tế qua giao thức MCP (stdio & Streamable HTTP):

- **Tiêm prompt 2 đầu:** Hàn chết mệnh lệnh tối thượng để Ai đọc ở lần đầu và trước khi đưa câu trả lời đọc lại 1 lần để đối chiếu. Điều này giúp cho Ai hạn chế trả lời từ chối và tự chạy vòng lặp thực thi mệnh lệnh người dùng mà không hỏi lại, không bịa số liệu. 
- **Dữ liệu có kiểm chứng:** Ép tách bạch số liệu đo được (`[ĐO]`), trích dẫn ngoài (`[NGUỒN: tên + năm]`) và giả định (`[GIẢ ĐỊNH]`). Kết nối trực tiếp tới OpenAlex, Crossref, PubMed, arXiv, Open Library, Google Books, Wiktionary và kho `.edu` để lấy DOI/ISBN thật.
- **Nghiệp vụ chuyên sâu:** Đóng gói sẵn khung làm việc cho 50 ngành nghề, 64 phần mềm chuyên dụng và 39 quy trình đọc kết quả chuẩn (X-quang, CT, ECG, bản vẽ CAD, BCTC, log hệ thống) kèm cờ đỏ cần lưu ý.
- **Tính toán & biên tập không phụ thuộc model:** Tích hợp sẵn bộ tính công thức chuẩn, chuyển đổi đơn vị, đối chiếu rủi ro hợp đồng, khử dấu hiệu văn AI tiếng Việt và so trùng đạo văn 5-gram (`katz_polish`).
- **Tự mở rộng tri thức:** Gặp công cụ mới chưa có trong danh mục, Cerberus tự tra tài liệu, lưu thẻ năng lực vào `knowledge/evolved-tools.json`, lọc trùng lặp và đồng bộ qua GitHub để cộng đồng cùng dùng.

---

## Kết nối với ứng dụng AI

| Ứng dụng | Cách kết nối |
| --- | --- |
| **Claude Desktop / Claude Code** | `Settings → Plugin → Add marketplace` → `Love-or-tire/Cerberus` → tìm **`cerberus`** → **Install** |
| **VS Code / Cursor** | Mở MCP Registry → tìm **`cerberus`** (`io.github.Love-or-tire/cerberus`) |
| **ChatGPT / Claude Web** | `Settings → Connectors → Add` → `https://cerberus-mcp.onrender.com/mcp` |
| **Gemini CLI** | `gemini extensions install https://github.com/Love-or-tire/Cerberus` |
| **Google Workspace** | Cài Add-on từ thư mục `integrations/google/` |

---

## Các nhóm mô-đun

Bật hoặc tắt từng nhóm theo nhu cầu qua giao diện cục bộ :

| Mô-đun | Mặc định | Ghi chú |
| --- | :---: | --- |
| **Hệ thống & Xuất cấu hình** | Bật | |
| **Khung nghiệp vụ (50 nghề)** | Bật | |
| **Tính toán & So sánh** | Bật | |
| **Đọc dữ liệu & Phần mềm** | Bật | |
| **Biên tập & Kiểm định** | Bật | |
| **Tra cứu & Suy luận** | Bật | |
| **Học thuật & Thư viện số** | Bật | |
| **Mở rộng & Đồng bộ Git** | Bật | |
| **Bộ nhớ & Tìm kiếm BM25** | Bật | lưu local và khôi phục phiên |
| **Cổng thông tin chính thống** | Bật | (23 nguồn nhà nước & tài liệu nội bộ) |
| **Hội đồng đa mô hình** | Tắt | Đấu trường phản biện cho đến khi còn 1 cái đúng, cái tốt nhất |
| **An ninh mạng (Redteam)** | Tắt | *(chỉ kích hoạt khi khai báo phạm vi hợp lệ)* |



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
