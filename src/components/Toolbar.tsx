import React from "react";
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  BookOpenText,
  FolderOpen,
  Moon,
  PanelLeft,
  PanelLeftClose,
  SlidersHorizontal,
  Sun,
} from "lucide-react";
import type { ThemeId } from "../lib/storage/preferences";
import "./Toolbar.css";

interface ToolbarProps {
  isBookOpen: boolean;
  isLoading: boolean;
  bookTitle?: string;
  bookAuthor?: string;
  fileName?: string;
  sidebarOpen: boolean;
  settingsOpen: boolean;
  isCurrentBookmarked: boolean;
  appTheme: ThemeId;
  onBackToLibrary: () => void;
  onToggleSidebar: () => void;
  onToggleBookmark: () => void;
  onToggleSettings: () => void;
  onOpenEpub: () => void;
  onChangeAppTheme: (theme: ThemeId) => void;
}

const THEME_OPTIONS: ReadonlyArray<{
  id: ThemeId;
  label: string;
  Icon: React.ComponentType<{ size?: number; strokeWidth?: number; "aria-hidden"?: boolean }>;
}> = [
  { id: "paper", label: "Giao diện sáng (Paper)", Icon: Sun },
  { id: "sepia", label: "Giao diện ấm (Sepia)", Icon: BookOpenText },
  { id: "dark", label: "Giao diện tối (Dark)", Icon: Moon },
];

export const Toolbar: React.FC<ToolbarProps> = ({
  isBookOpen,
  isLoading,
  bookTitle,
  bookAuthor,
  fileName,
  sidebarOpen,
  settingsOpen,
  isCurrentBookmarked,
  appTheme,
  onBackToLibrary,
  onToggleSidebar,
  onToggleBookmark,
  onToggleSettings,
  onOpenEpub,
  onChangeAppTheme,
}) => {
  const displayTitle = bookTitle?.trim() || fileName || "";
  const displayAuthor =
    bookAuthor && bookAuthor !== "Không rõ tác giả" ? bookAuthor.trim() : "";
  const tooltipText = displayAuthor ? `${displayTitle} — ${displayAuthor}` : displayTitle;

  return (
    <header className="toolbar">
      <div className="toolbar-left">
        {isBookOpen ? (
          <>
            <button
              type="button"
              className="icon-btn"
              onClick={onBackToLibrary}
              title="Quay lại thư viện"
              aria-label="Quay lại thư viện"
            >
              <ArrowLeft size={18} strokeWidth={1.75} aria-hidden={true} />
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={onToggleSidebar}
              title={sidebarOpen ? "Ẩn mục lục" : "Hiện mục lục"}
              aria-label={sidebarOpen ? "Ẩn mục lục" : "Hiện mục lục"}
              aria-expanded={sidebarOpen}
              aria-controls="toc-sidebar"
            >
              {sidebarOpen ? (
                <PanelLeftClose size={18} strokeWidth={1.75} aria-hidden={true} />
              ) : (
                <PanelLeft size={18} strokeWidth={1.75} aria-hidden={true} />
              )}
            </button>
            {displayTitle && (
              <div className="toolbar-book-meta" title={tooltipText}>
                <span className="toolbar-book-title">{displayTitle}</span>
                {displayAuthor && (
                  <span className="toolbar-book-author">· {displayAuthor}</span>
                )}
              </div>
            )}
          </>
        ) : (
          <span className="app-brand">
            <BookOpen size={16} strokeWidth={1.75} className="app-brand-icon" aria-hidden={true} />
            <span className="app-title">EPUB Reader</span>
          </span>
        )}
      </div>

      <div className="toolbar-right">
        {isBookOpen && (
          <>
            <button
              type="button"
              className={`icon-btn${isCurrentBookmarked ? " is-active" : ""}`}
              onClick={onToggleBookmark}
              title={
                isCurrentBookmarked
                  ? "Bỏ đánh dấu vị trí này"
                  : "Đánh dấu vị trí đang đọc"
              }
              aria-label={
                isCurrentBookmarked
                  ? "Bỏ đánh dấu vị trí này"
                  : "Đánh dấu vị trí đang đọc"
              }
              aria-pressed={isCurrentBookmarked}
            >
              {isCurrentBookmarked ? (
                <BookmarkCheck size={17} strokeWidth={1.75} aria-hidden={true} />
              ) : (
                <Bookmark size={17} strokeWidth={1.75} aria-hidden={true} />
              )}
            </button>
            <button
              type="button"
              data-settings-trigger="true"
              className={`icon-btn${settingsOpen ? " is-active" : ""}`}
              onClick={onToggleSettings}
              title="Cài đặt đọc (font, cỡ chữ, giãn dòng, nền đọc)"
              aria-label="Cài đặt đọc"
              aria-expanded={settingsOpen}
              aria-controls="reader-settings-panel"
            >
              <SlidersHorizontal size={17} strokeWidth={1.75} aria-hidden={true} />
            </button>
          </>
        )}

        <div
          className="theme-switcher"
          role="radiogroup"
          aria-label="Giao diện ứng dụng"
        >
          {THEME_OPTIONS.map(({ id, label, Icon }) => {
            const active = appTheme === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                className={`theme-switcher-btn${active ? " is-active" : ""}`}
                onClick={() => onChangeAppTheme(id)}
                title={label}
                aria-label={label}
              >
                <Icon size={15} strokeWidth={1.75} aria-hidden={true} />
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className="btn-open"
          onClick={onOpenEpub}
          disabled={isLoading}
        >
          <FolderOpen size={15} strokeWidth={1.75} aria-hidden={true} />
          <span>{isLoading ? "Đang mở..." : "Mở EPUB"}</span>
        </button>
      </div>
    </header>
  );
};
