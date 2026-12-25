import React from "react";
import { BookOpen, FileWarning, Link2, Trash2 } from "lucide-react";
import type { BookEntry } from "../lib/storage/library";
import type { LibraryViewMode } from "../lib/storage/preferences";
import "./BookCard.css";

interface BookCardProps {
  book: BookEntry;
  viewMode: LibraryViewMode;
  isMissing: boolean;
  onOpen: (book: BookEntry) => void;
  onRelink: (book: BookEntry) => void;
  onRemove: (book: BookEntry) => void;
}

export const BookCard: React.FC<BookCardProps> = ({
  book,
  viewMode,
  isMissing,
  onOpen,
  onRelink,
  onRemove,
}) => {
  const handleCardActivate = () => {
    if (isMissing) {
      onRelink(book);
    } else {
      onOpen(book);
    }
  };

  return (
    <article
      className={`book-card book-card--${viewMode}${isMissing ? " is-missing" : ""}`}
    >
      <button
        type="button"
        className="book-card-main"
        onClick={handleCardActivate}
        title={
          isMissing
            ? `${book.title} — Không tìm thấy file gốc (${book.filePath})`
            : `Mở "${book.title}"`
        }
      >
        <div className="book-cover">
          {book.coverDataUrl ? (
            <img
              src={book.coverDataUrl}
              alt={`Bìa sách ${book.title}`}
              loading="lazy"
            />
          ) : (
            <div className="book-cover-placeholder" aria-hidden={true}>
              <BookOpen size={viewMode === "grid" ? 32 : 20} strokeWidth={1.5} />
            </div>
          )}

          {isMissing && (
            <span className="book-missing-badge" aria-label="Không tìm thấy file gốc">
              <FileWarning size={13} strokeWidth={2} aria-hidden={true} />
              <span>Thiếu file</span>
            </span>
          )}
        </div>

        <div className="book-meta">
          <h2 className="book-title">{book.title}</h2>
          <p className="book-author">{book.author}</p>
          {isMissing && (
            <p className="book-missing-note">
              File gốc đã bị di chuyển, đổi tên hoặc xóa.
            </p>
          )}
        </div>
      </button>

      <div className="book-actions">
        {isMissing && (
          <button
            type="button"
            className="book-action-btn book-action-btn--relink"
            onClick={() => onRelink(book)}
            title="Chọn lại đường dẫn file EPUB gốc"
            aria-label={`Liên kết lại file cho ${book.title}`}
          >
            <Link2 size={14} strokeWidth={1.75} aria-hidden={true} />
            <span>Liên kết lại</span>
          </button>
        )}
        <button
          type="button"
          className="book-action-btn book-action-btn--remove"
          onClick={() => onRemove(book)}
          title="Xóa khỏi thư viện (không xóa file trên máy)"
          aria-label={`Xóa ${book.title} khỏi thư viện`}
        >
          <Trash2 size={14} strokeWidth={1.75} aria-hidden={true} />
          {viewMode === "list" && <span>Xóa</span>}
        </button>
      </div>
    </article>
  );
};
