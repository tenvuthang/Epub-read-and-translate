# PROJECT_STATE

_Cập nhật: 2026-12-25_

## Giai đoạn hiện tại
**MVP 0.2 (`v0.2.0`) — Đã nghiệm thu thành công và phát hành tag `v0.2.0`.** Sẵn sàng chuyển sang Milestone 0.3 (Translation MVP) khi Project Owner phê duyệt phạm vi.

## Đã hoàn thành ở MVP 0.2 (`v0.2.0` — Đã nghiệm thu PO)
- **Pha 2.1:** Design Tokens 3 tầng (`tokens.css`), 3 theme độc lập App/Reading (Paper/Sepia/Dark; mặc định Dark), `lucide-react`, tách component tái sử dụng, Accessibility (`:focus-visible`, `aria-expanded`, `prefers-reduced-motion`), xóa dead code (`ReaderView.tsx/.css`, `react.svg`, `tauri.svg`), đưa `.agents/` vào `.gitignore`.
- **Pha 2.2:** Library List/Grid, trích xuất metadata & nén thumbnail bìa, Rust commands mỏng (`check_epub_exists`, `read_epub_file`) đọc lại file sau restart, xử lý file thiếu + Liên kết lại file (giữ nguyên vị trí đọc & bookmark), hiển thị metadata trên Toolbar.
- **Pha 2.3:** Reader Settings (Reading Theme độc lập, font chữ, cỡ chữ, giãn dòng, độ rộng dòng 60–75 ký tự), lưu bền vững, Chương trước/sau, thanh tiến độ & `%`, TOC highlight, fix xung đột cuộn `.epub-host` + `spine.hooks.content` + `overflow-anchor: none`.
- **Pha 2.4:** Bookmarks tách biệt theo từng `bookId` (nút đánh dấu nhanh trên Toolbar, tab Mục lục/Đánh dấu trong Sidebar). Bỏ qua tìm kiếm trong sách theo quyết định PO (ADR-013).
- Mở rộng `ReaderEngine` / `EpubJsEngine` với `ReadingSettings`, `applySettings()`, `ReaderLocation` và `onReaderLocationChange()`:
  - Tiêm Reading Theme (**Paper**, **Sepia**, **Dark** — độc lập App Theme), Font chữ (Mặc định / Serif / Sans / Mono), Cỡ chữ (14–28px), Giãn dòng (1.3–2.2) và Độ rộng dòng đọc (Hẹp 620px / Vừa 740px / Rộng 900px / Đầy 100%, thích ứng cửa sổ nhỏ) trực tiếp vào iframe EPUB qua `<style id="epub-reader-theme-style">`, không làm mất ảnh và tự giữ nguyên vị trí CFI khi đổi cấu hình.
  - Tính phần trăm tiến độ bất đồng bộ (`book.locations.generate(1600)` chạy nền, fallback spine) và chuyển chương trước/sau theo spine.
- Lưu bền vững toàn bộ `readingSettings` trong `preferences.ts` (`epub-reader:preferences`).
- Tạo `ReaderSettingsPanel` (mở từ nút Cài đặt đọc trên Toolbar, đóng bằng `Escape` hoặc click ngoài, có nút Đặt lại mặc định), `ReadingFooter` (Chương trước/sau, thanh tiến độ & %) và cập nhật `Sidebar` (chuẩn hóa `href` để highlight chính xác chương đang đọc + tự cuộn vào vùng nhìn thấy).

## Đã hoàn thành ở MVP 0.2 — Pha 2.2 (đã Pass kiểm thử PO)
- Bổ sung 2 Rust command mỏng (`check_epub_exists`, `read_epub_file`) trong `src-tauri/src/lib.rs` (kiểm tra đuôi `.epub`, trả binary `tauri::ipc::Response`) giúp mở lại sách trong Library bền vững sau khi khởi động lại app (ADR-012).
- Mở rộng `ReaderEngine` / `EpubJsEngine` với `BookMetadata`, `getMetadata()` và `extractEpubMetadata()` (nén ảnh bìa thumbnail qua canvas ≤ 240px JPEG, fallback tiêu đề/tác giả rõ ràng).
- Xây dựng tầng lưu trữ `library.ts`, `positions.ts` (tương thích ngược `epub-reader:positions`, tự di chuyển key khi relink), `epubFileAccess.ts` và lưu chế độ Grid/List trong `preferences.ts`.
- Xây dựng `LibraryView` (List/Grid), `BookCard` (bìa, tên sách, tác giả, trạng thái file thiếu + nút Liên kết lại / Xóa) và cập nhật `Toolbar` (nút quay lại Thư viện, hiển thị metadata tên sách + tác giả với fallback tên file).

## Đã hoàn thành ở MVP 0.2 — Pha 2.1 (đã Pass kiểm thử PO)
- Lưu kế hoạch MVP 0.2 vào `docs/MVP_0.2_PLAN.md` và cập nhật các quyết định ADR 008–012 vào `docs/DECISIONS.md`.
- Đưa `.agents/` vào `.gitignore`, xóa dead code `ReaderView.tsx` / `ReaderView.css`, cài duy nhất `lucide-react`.
- Xây dựng Design Tokens 3 tầng (`src/styles/tokens.css`) với 3 theme cố định (**Paper**, **Sepia**, **Dark**; mặc định **Dark**), tách biệt độc lập `data-app-theme` và `data-reading-theme`.
- Lưu bền vững cấu hình theme trong `src/lib/storage/preferences.ts` (`epub-reader:preferences`).
- Tách component tái sử dụng (`Toolbar`, `ErrorBanner`, `WelcomeView`), chuẩn hóa `Sidebar`, thay toàn bộ emoji bằng icon `lucide-react`.
- Bổ sung nền tảng Accessibility: `:focus-visible`, `aria-expanded`, `aria-controls`, `aria-label`, `role="radiogroup"`, `prefers-reduced-motion`.
- Giữ nguyên 100% logic MVP 0.1 (`ReaderEngine`, `EpubJsEngine`, cuộn liên tục, TOC, lưu/khôi phục vị trí `epub-reader:positions`).

## Đã xác nhận (Project Owner tự test trên `tauri dev`)
- Mở EPUB nhiều ảnh.
- Cuộn liên tục.
- Mục lục nhảy đúng chương ngay lần bấm đầu.
- Bấm nhanh liên tiếp hai mục không nhảy ngược.
- File giả .epub báo lỗi, không treo.
- Lưu và khôi phục vị trí đọc (Save/Restore Position qua `epub-reader:positions` trên `localStorage`, không còn màn hình trắng khi mở lại sách).

## Đồng nhất Development & Production
- Đã rebuild `npm run tauri build` (2026-11-23) để `epub-reader.exe` và `EPUB Reader_0.1.0_x64-setup.exe` nhúng đúng mã nguồn mới nhất (chứa `initialLocation`, `onLocationChange`, `visibility: hidden` và flush khi đóng cửa sổ).
- Không thay đổi kiến trúc `ReaderEngine` (chỉ bổ sung tham số/callback tùy chọn tương thích ngược) và giữ nguyên `localStorage` (`epub-reader:positions`).
- Lưu ý tách biệt dữ liệu: `tauri dev` chạy trên origin `http://localhost:1420`, còn bản `.exe` production chạy trên `http://tauri.localhost`, nên `localStorage` của hai môi trường tách riêng theo thiết kế WebView2 (dữ liệu đọc của bản `.exe` vẫn bền vững qua các lần đóng/mở app `.exe`).

## Trạng thái build & GitHub
- `npx tsc --noEmit`: Pass.
- `npm run build`: Pass.
- `npm run tauri build`: Pass (`src-tauri/target/release/epub-reader.exe` và `src-tauri/target/release/bundle/nsis/EPUB Reader_0.1.0_x64-setup.exe`).
- GitHub: Đồng bộ lên nhánh `main` (`origin/main`).

## Chưa kiểm chứng
- Kiểm thử runtime trên bản production `.exe` và bộ cài đặt NSIS mới build (`EPUB Reader_0.1.0_x64-setup.exe`).
- Sách EPUB dùng NCX (người dùng quyết định bỏ qua đợt này).

## Giới hạn đã biết
- DRM không hỗ trợ.
- Fixed layout có thể hiển thị khác.
- Chất lượng ảnh chưa rõ do sách gốc hay do app.

## Bước tiếp theo
1. Project Owner cài đặt/chạy thử bản `.exe` và NSIS installer mới để xác nhận runtime production.
2. Đóng MVP 0.1 sau khi test bản production đạt yêu cầu.
3. Cân nhắc danh sách sách gần đây (Proposal, chưa chốt) hoặc chọn milestone kế tiếp.

## Ghi chú vận hành
- Chạy dev bằng `npm run tauri dev`.
- Windows Smart App Control từng chặn Cargo build.
- `localStorage` của bản dev và bản cài đặt là tách riêng.
