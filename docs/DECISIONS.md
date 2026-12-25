# DECISIONS (ADR)

| ADR | Quyết định | Trạng thái |
|---|---|---|
| 001 | Windows desktop, Tauri 2 | Đã chốt |
| 002 | React + **TypeScript** + Vite (không dùng JavaScript thuần) | Đã chốt 2026-10-06 |
| 003 | Reader-first; MVP 0.1 chỉ đọc EPUB | Đã chốt |
| 004 | Bọc EPUB.js sau interface `ReaderEngine` | Đã chốt 2026-10-06 |
| 005 | Gemini API là provider dịch đầu tiên (giai đoạn sau); OpenRouter chưa chọn | Đã chốt |
| 006 | `/docs` là source of truth giữa các chat | Đã chốt |
| 007 | Chế độ đọc: cuộn (scrolled), không phân trang | Đã chốt 2026-10-06 |
| 008 | Styling MVP 0.2: Plain CSS + CSS Variables (không dùng Tailwind CSS) | Đã chốt 2026-12-25 |
| 009 | Icon: sử dụng `lucide-react` (chỉ thêm duy nhất dependency này) | Đã chốt 2026-12-25 |
| 010 | Theme: 3 theme cố định (Paper, Sepia, Dark; mặc định Dark); App Theme và Reading Theme độc lập | Đã chốt 2026-12-25 |
| 011 | `.agents/` đưa vào `.gitignore` | Đã chốt 2026-12-25 |
| 012 | Library file access sau restart: dùng Rust command mỏng kiểm tra/đọc `.epub`; định danh sách bằng `bookId` nội bộ tương thích ngược `epub-reader:positions` | Đã chốt 2026-12-25 |
| 013 | Bỏ qua tính năng tìm kiếm văn bản trong sách ở MVP 0.2 (người dùng chưa có nhu cầu) | Đã chốt 2026-12-25 |

## Chi tiết

**ADR-002 TypeScript.** Lý do: User cần review code AI sinh ra; kiểu dữ liệu giúp đọc/kiểm tra dễ hơn; đổi JS→TS về sau tốn công. Loại bỏ: JavaScript thuần.

**ADR-004 ReaderEngine Đã chốt 2026-10-06.** EPUB.js có thể có giới hạn với một số EPUB. Bọc sau interface (open, next, prev, goTo, getToc, destroy) để có thể thay/bổ sung engine mà không sửa UI. Đánh đổi: thêm một lớp mỏng.

**ADR-005 Provider.** OpenRouter là gateway, không mâu thuẫn kiến trúc nhưng chưa dùng (lo ngại rủi ro account/API; chưa cần multi-model). Không đổi chỉ vì có free model.

**ADR-007 Scrolled.** Quyết định của User.
