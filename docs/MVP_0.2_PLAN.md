# MVP 0.2 — Kế hoạch triển khai (Reader Usability)

_Cập nhật: 2026-12-25 · Trạng thái: Đã được Project Owner phê duyệt_

## 1. Quyết định kỹ thuật đã chốt

| Hạng mục | Quyết định |
|---|---|
| CSS | Plain CSS + CSS Variables (3 tầng token: primitive → semantic → component), không dùng Tailwind CSS |
| Icon | `lucide-react` (chỉ thêm duy nhất dependency này) |
| Theme | 3 theme cố định: **Paper**, **Sepia**, **Dark** (mặc định: **Dark**) |
| Phân tách Theme | **App Theme** và **Reading Theme** quản lý và lưu độc lập |
| `.agents/` | Đưa vào `.gitignore` |
| `ReaderEngine` | Mở rộng tương thích ngược theo nhu cầu thực tế từng pha; UI không phụ thuộc trực tiếp vào EPUB.js |
| `ReaderView.tsx / .css` | Xóa (đã xác nhận dead code, không có tham chiếu) |
| Đọc lại file Library sau restart | Dùng Rust command mỏng trong `src-tauri/src/lib.rs` (`check_epub_exists`, `read_epub_file` chỉ nhận `.epub`) |
| Định danh sách | Dùng `bookId` nội bộ cho Library/Bookmarks; tự động cập nhật key vị trí khi relink file và tương thích ngược `epub-reader:positions` |
| Thứ tự pha | **Pha 2.1 → Pha 2.2 → Pha 2.3 → Pha 2.4** |

## 2. Giới hạn phạm vi (Non-goals)

- Không triển khai Translation Engine, PDF/DOCX, cloud sync.
- Không đóng gói installer / `.exe`, không tạo Git tag hay GitHub Release `v0.2.0`.
- Giữ nguyên toàn bộ chức năng MVP 0.1: mở EPUB, cuộn liên tục (ADR-007), TOC, Save/Restore Position (`epub-reader:positions`), xử lý lỗi file hỏng không crash.

## 3. Lộ trình 4 pha

### Pha 2.1 — Foundation & UI Architecture
- Thêm `.agents/` vào `.gitignore`, xóa `ReaderView.tsx` & `ReaderView.css`, cài `lucide-react`.
- Tạo `src/styles/tokens.css` (CSS Variables cho App Theme & Reading Theme: Paper, Sepia, Dark; mặc định Dark).
- Tạo `src/lib/storage/preferences.ts` lưu bền vững cấu hình theme.
- Tách component tái sử dụng: `Toolbar`, `ErrorBanner`, `WelcomeView`; chuẩn hóa `Sidebar`.
- Thay toàn bộ emoji bằng `lucide-react`, loại bỏ nền trắng cố định trên `.reader-wrapper`.
- Thiết lập Accessibility nền tảng: `:focus-visible`, `aria-expanded`, `aria-label`, `prefers-reduced-motion`, Tab order.

### Pha 2.2 — Library & Metadata
- Thêm Rust commands mỏng `check_epub_exists` / `read_epub_file` (kiểm tra đuôi `.epub`).
- Mở rộng `reader-engine` trích xuất `BookMetadata` (tên sách, tác giả, bìa nén thumbnail) với fallback rõ ràng.
- Tạo `src/lib/storage/library.ts` (`BookEntry` với `bookId`), `LibraryView` (List/Grid), `BookCard`.
- Xử lý file bị di chuyển/đổi tên/xóa: trạng thái rõ ràng, không làm hỏng Library, cho phép liên kết lại file hoặc xóa mục.
- Hiển thị metadata (tên sách, tác giả) trên Toolbar, tên file chỉ là fallback.

### Pha 2.3 — Reader Settings & Reading Experience
- Mở rộng `ReaderEngine` / `EpubJsEngine`: `applySettings(ReadingSettings)` (font, cỡ chữ, giãn dòng, lề/độ rộng cột 60–75 ký tự, Reading Theme ghi đè an toàn stylesheet EPUB, không mất CFI) và báo cáo `ReaderLocation` (`cfi`, `href`, `percentage` với `locations.generate` bất đồng bộ).
- Tạo `ReaderSettingsPanel` và `ReadingFooter` (chương trước/sau, thanh tiến độ & %).
- Đồng bộ và highlight chương đang đọc trong `Sidebar` (TOC).

### Pha 2.4 — Bookmarks & Polish
- Tạo `src/lib/storage/bookmarks.ts` gắn chặt theo `bookId` và UI quản lý bookmark (thêm/bỏ đánh dấu nhanh trên Toolbar, tab Đánh dấu trong Sidebar, điều hướng & xóa).
- Bỏ qua tìm kiếm văn bản trong sách theo quyết định của Project Owner (ADR-013).
- Audit Accessibility, kiểm tra 3×3 tổ hợp theme và regression testing toàn bộ MVP 0.1 + 0.2.
