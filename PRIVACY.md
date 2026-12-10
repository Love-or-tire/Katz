# Privacy Policy — Cerberus Katz

Last updated: 2026-12-10. Applies to the marketplace edition (Claude, Antigravity, ChatGPT) and to the open-source project.

## Summary
The author does not collect, sell or share your data. The tools run deterministic code on the text you give them and return a result. There is no analytics, telemetry, advertising or account system.

## Marketplace edition (profile `marketplace`)
- **Local install (Claude, Antigravity):** the server runs on your computer over stdio. Text you send to a tool is processed in memory and returned to your AI assistant. Nothing is sent to the author.
- **Hosted endpoint (ChatGPT):** the server is operated by the publisher on an HTTPS host. Tool inputs are processed in memory and not stored or logged beyond standard request metadata (time, path, status, IP address) kept by the hosting provider for operations and abuse control. Rate limiting keeps IP counters in memory only.
- **Outbound network:** only `katz_source` with `action: "refresh"` fetches public pages (GET) from the Vietnamese government and education portals listed in `knowledge/official-sources.json`. Your text is not sent to them.
- **Stored on disk:** only the cache of those public pages and its index, under the data directory (`KATZ_DATA_DIR`). You can delete that directory at any time.
- **No credentials, no cloud sync, no learning journal, no third-party AI calls** in the marketplace edition.
- **Do not submit** government ID numbers, payment card numbers, health records or other sensitive personal data. The tools do not need them.

## Full edition (profile `full`, not distributed in marketplaces)
Optional features that you enable yourself: a local learning journal under `~/.Katz/katz/`, a multi-model council that sends your question to AI providers using **your own** API keys, and an optional `cloudEndpoint` sync that sends redacted summaries only to an endpoint you configure. These are off by default and are not present in the marketplace edition.

## Your choices
Delete the data directory to remove all stored data. Uninstall the plugin to stop all processing.

## Children
The service is not directed to children under 13.

## Contact
https://github.com/Love-or-tire/cerberus/issues — see `SUPPORT.md`.

---

## Tóm tắt tiếng Việt
Tác giả không thu thập dữ liệu. Bản marketplace chạy cục bộ (hoặc trên máy chủ HTTPS của nhà phát hành), không có khóa API, đồng bộ đám mây, nhật ký học hay gọi AI bên thứ ba. Chỉ `katz_source refresh` tải trang công khai của cổng thông tin chính thống. Đừng đưa số giấy tờ, thẻ thanh toán hay hồ sơ bệnh án vào công cụ. Xóa dữ liệu: xóa thư mục `KATZ_DATA_DIR`.
