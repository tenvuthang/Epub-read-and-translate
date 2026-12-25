# 📖 EPUB Reader & Translate

Ứng dụng Windows Desktop giúp mở, đọc và (trong các milestone kế tiếp) dịch sách điện tử định dạng **EPUB** với mục tiêu giữ nguyên cấu trúc trình bày (XHTML, CSS, hình ảnh, font chữ, mục lục) tốt nhất có thể.

---

## ✨ Tính năng hiện tại (v0.2.0 — MVP 0.2 Reader Usability)

### 1. Thư viện sách & Metadata (Library)
- **Quản lý thư viện cục bộ**: Hiển thị danh sách sách đã mở theo chế độ **Lưới (Grid)** hoặc **Danh sách (List)**, tự lưu chế độ hiển thị và sắp xếp theo lần đọc gần nhất.
- **Metadata & ảnh bìa**: Tự động trích xuất tên sách, tác giả và ảnh bìa (nén thumbnail nhẹ) từ file EPUB; ưu tiên hiển thị tên sách/tác giả trên thanh công cụ thay vì tên file thô (có fallback rõ ràng khi thiếu metadata).
- **Mở lại bền vững sau khi khởi động lại app**: Đọc trực tiếp file gốc qua command Rust mỏng (`check_epub_exists`, `read_epub_file`) mà không nhân bản file EPUB trên ổ cứng.
- **Xử lý file bị di chuyển/xóa an toàn**: Phát hiện file thiếu mà không làm hỏng thư viện, hiển thị badge **"Thiếu file"**, cho phép **Liên kết lại file** (giữ nguyên vị trí đọc & bookmark) hoặc **Xóa khỏi thư viện**.

### 2. Trải nghiệm đọc & Tùy chỉnh (Reader Settings & Controls)
- **Chế độ đọc cuộn liên tục (Scrolled Continuous)**: Cuộn mượt qua các chương (kể cả sách nhiều ảnh), không bị nảy cuộn hay hở nền khi đóng/mở thanh bên.
- **3 Theme cố định (Paper / Sepia / Dark — mặc định Dark)**: **App Theme** và **Reading Theme** quản lý độc lập, đồng bộ mượt giữa giao diện ứng dụng và nội dung sách trong iframe EPUB.
- **Tùy chỉnh hiển thị đọc**: Cỡ chữ (`14–28px`), Font chữ (Mặc định / Serif / Sans / Mono), Giãn dòng (`1.3–2.2`), Lề & độ rộng dòng đọc (Hẹp / Vừa ~65–75 ký tự / Rộng / Đầy — tự thích ứng theo kích thước cửa sổ). Toàn bộ cài đặt được lưu bền vững và áp dụng tức thì mà không làm mất vị trí đọc.
- **Điều khiển đọc & định hướng**: Nút **Chương trước / Chương sau**, thanh tiến độ & phần trăm đọc (`%`), đồng bộ và tự động **highlight chương đang đọc** trong Mục lục.

### 3. Mục lục, Bookmarks & Lưu vị trí đọc
- **Sidebar 2 tab (Mục lục & Đánh dấu)**:
  - **Mục lục đa cấp (TOC)**: Nhảy chính xác tới đầu chương (chờ tải ảnh và căn chỉnh), highlight chương hiện tại.
  - **Bookmarks theo từng cuốn sách**: Đánh dấu nhanh trên thanh công cụ, hiển thị tên chương + `%` + thời gian, nhảy tới đúng vị trí CFI và xóa từng mục; tách biệt hoàn toàn giữa các sách.
- **Lưu & khôi phục vị trí đọc (CFI)**: Tự động lưu vị trí đọc và khôi phục khi mở lại sách.
- **Accessibility & Icon**: Bộ icon đồng bộ bằng `lucide-react`, hỗ trợ `:focus-visible`, `aria-expanded`, `aria-label`, `role="tablist"`, `prefers-reduced-motion`.
- **Xử lý lỗi an toàn**: Kiểm tra chữ ký ZIP (`PK`), timeout 20 giây, chống race condition và báo lỗi rõ ràng khi gặp file hỏng.

---

## 🛠️ Công nghệ sử dụng (Tech Stack)

- **Desktop Framework**: [Tauri 2](https://v2.tauri.app/) (`com.epubreader.desktop` — Rust backend + WebView2)
- **Frontend**: React 19 + TypeScript + Vite
- **Styling & Icons**: Plain CSS + CSS Variables (3 tầng Design Tokens) + `lucide-react`
- **EPUB Engine**: `epubjs` (được bọc cô lập sau interface `ReaderEngine` — ADR-004)
- **Tauri Plugins**: `@tauri-apps/plugin-dialog`, `@tauri-apps/plugin-fs`

---

## 📂 Cấu trúc thư mục

```text
Epub file reader/
├── docs/                                 # Tài liệu thiết kế, ADR & trạng thái dự án
│   ├── images/                           # Hình ảnh chụp màn hình ứng dụng
│   ├── DECISIONS.md                      # Các quyết định kiến trúc (ADR 001–013)
│   ├── MVP_0.2_PLAN.md                   # Kế hoạch triển khai MVP 0.2
│   ├── PROJECT_STATE.md                  # Trạng thái tiến độ hiện tại
│   └── PROMPT_01_ANTIGRAVITY.md
├── src/
│   ├── styles/
│   │   └── tokens.css                    # Design Tokens 3 tầng (App Theme & Reading Theme)
│   ├── lib/
│   │   ├── reader-engine/                # Lớp trừu tượng hóa ReaderEngine (ADR-004)
│   │   │   ├── ReaderEngine.ts           # Interface chuẩn cho trình đọc
│   │   │   ├── EpubJsEngine.ts           # Triển khai bằng EPUB.js (nơi duy nhất import epubjs)
│   │   │   └── index.ts
│   │   └── storage/                      # Tầng lưu trữ bền vững & truy cập file EPUB
│   │       ├── bookmarks.ts              # Quản lý Bookmarks theo bookId
│   │       ├── epubFileAccess.ts         # Wrapper gọi Rust commands
│   │       ├── library.ts                # Quản lý Library & relink file
│   │       ├── positions.ts              # Lưu/khôi phục CFI tương thích ngược MVP 0.1
│   │       └── preferences.ts            # Lưu App Theme, Reading Settings & Grid/List
│   ├── components/
│   │   ├── BookCard.tsx / .css           # Thẻ sách (Grid/List & trạng thái file thiếu)
│   │   ├── ErrorBanner.tsx / .css        # Banner cảnh báo lỗi
│   │   ├── LibraryView.tsx / .css        # Màn hình Thư viện sách
│   │   ├── ReaderSettingsPanel.tsx / .css# Bảng cài đặt đọc
│   │   ├── ReadingFooter.tsx / .css      # Thanh chương trước/sau & tiến độ %
│   │   ├── Sidebar.tsx / .css            # Thanh bên 2 tab (Mục lục & Đánh dấu)
│   │   ├── Toolbar.tsx / .css            # Thanh công cụ chính & App Theme switcher
│   │   └── WelcomeView.tsx / .css        # Màn hình chào mừng & trạng thái đang tải
│   ├── App.tsx / App.css
│   └── main.tsx
├── src-tauri/                            # Tauri Rust Backend
│   ├── capabilities/default.json         # Cấu hình quyền hạn tối thiểu
│   ├── src/lib.rs                        # Khởi tạo plugins + Rust commands đọc EPUB
│   ├── Cargo.toml
│   └── tauri.conf.json
├── PROJECT_BRIEF.md
├── ROADMAP.md
├── package.json
└── vite.config.ts
```

---

## 💻 Hướng dẫn cho Nhà phát triển (Build từ mã nguồn)

### 1. Yêu cầu môi trường (Prerequisites)
- **Hệ điều hành**: Windows 10/11 (có sẵn Microsoft Edge WebView2)
- **Node.js**: `>= 18.x`
- **Rust & Cargo**: Cài đặt qua [rustup.rs](https://rustup.rs/)
- **Visual Studio C++ Build Tools**: Chọn workload *"Desktop development with C++"*

> **Lưu ý trên Windows**:
> - *Smart App Control (SAC)* trên Windows có thể chặn build script của Cargo nếu đặt project trong thư mục `Downloads`.
> - Dữ liệu `localStorage` giữa bản chạy thử (`tauri dev`) và bản cài đặt (`.exe`) là tách riêng nhau.

### 2. Cài đặt & Chạy thử
```bash
# Cài đặt dependencies
npm install

# Chạy chế độ phát triển (Dev)
npm run tauri dev

# Kiểm tra kiểu TypeScript & Build Frontend
npx tsc --noEmit
npm run build

# Đóng gói bộ cài đặt Windows (.exe NSIS)
npm run tauri build
```

---

## 🗺️ Lộ trình phát triển (Roadmap)

Xem chi tiết lộ trình đầy đủ tại [ROADMAP.md](./ROADMAP.md).

- [x] **v0.1.0 — MVP 0.1 (Reader)**: Mở và đọc EPUB trên Windows Desktop, cuộn liên tục, mục lục đa cấp, xử lý lỗi file hỏng, lưu/khôi phục vị trí đọc.
- [x] **v0.2.0 — MVP 0.2 (Reader Usability)**: Thư viện sách (Grid/List, metadata/cover, relink file thiếu), 3 Theme độc lập App/Reading (Paper/Sepia/Dark), Reader Settings (font, cỡ chữ, giãn dòng, độ rộng dòng), Chương trước/sau, thanh tiến độ `%`, TOC highlight và Bookmarks theo sách.
- [ ] **Milestone tiếp theo (0.3 — Translation MVP)**: Dịch nội dung EPUB sang tiếng Việt (hướng ưu tiên: Gemini API), giữ nguyên cấu trúc HTML/CSS/hình ảnh, hiển thị tiến trình (`%`, `ETA`) và hỗ trợ resume.

---

## ⚠️ Giới hạn đã biết (Known Limitations)

1. **Sách có DRM**: Không hỗ trợ mở các file EPUB bị khóa bản quyền (Adobe DRM, Apple FairPlay...).
2. **Sách Fixed-Layout**: Một số sách dàn trang cố định có thể hiển thị khác biệt ở chế độ cuộn dọc.
3. **Tìm kiếm văn bản trong sách**: Chưa triển khai trong v0.2.0 (tạm bỏ qua theo quyết định ADR-013).

---

## 📄 Giấy phép (License)

Xem chi tiết trong file [LICENSE](./LICENSE).
