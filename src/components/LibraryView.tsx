import React from "react";
import { FolderPlus, LayoutGrid, List } from "lucide-react";
import type { BookEntry } from "../lib/storage/library";
import type { LibraryViewMode } from "../lib/storage/preferences";
import { BookCard } from "./BookCard";
import { WelcomeView } from "./WelcomeView";
import "./LibraryView.css";

interface LibraryViewProps {
  books: BookEntry[];
  missingBookIds: ReadonlySet<string>;
  viewMode: LibraryViewMode;
  isLoading: boolean;
  onChangeViewMode: (mode: LibraryViewMode) => void;
  onAddEpub: () => void;
  onOpenBook: (book: BookEntry) => void;
  onRelinkBook: (book: BookEntry) => void;
  onRemoveBook: (book: BookEntry) => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  books,
  missingBookIds,
  viewMode,
  isLoading,
  onChangeViewMode,
  onAddEpub,
  onOpenBook,
  onRelinkBook,
  onRemoveBook,
}) => {
  if (isLoading) {
    return <WelcomeView mode="loading" onOpenEpub={onAddEpub} />;
  }

  if (books.length === 0) {
    return <WelcomeView mode="idle" onOpenEpub={onAddEpub} />;
  }

  return (
    <section className="library-view" aria-label="Thư viện sách">
      <div className="library-header">
        <div className="library-heading">
          <h1 className="library-title">Thư viện sách</h1>
          <span className="library-count">{books.length} cuốn</span>
        </div>

        <div className="library-controls">
          <div
            className="view-mode-toggle"
            role="radiogroup"
            aria-label="Chế độ hiển thị thư viện"
          >
            <button
              type="button"
              role="radio"
              aria-checked={viewMode === "grid"}
              className={`view-mode-btn${viewMode === "grid" ? " is-active" : ""}`}
              onClick={() => onChangeViewMode("grid")}
              title="Hiển thị dạng lưới"
              aria-label="Hiển thị dạng lưới"
            >
              <LayoutGrid size={15} strokeWidth={1.75} aria-hidden={true} />
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={viewMode === "list"}
              className={`view-mode-btn${viewMode === "list" ? " is-active" : ""}`}
              onClick={() => onChangeViewMode("list")}
              title="Hiển thị dạng danh sách"
              aria-label="Hiển thị dạng danh sách"
            >
              <List size={15} strokeWidth={1.75} aria-hidden={true} />
            </button>
          </div>

          <button type="button" className="btn-secondary" onClick={onAddEpub}>
            <FolderPlus size={15} strokeWidth={1.75} aria-hidden={true} />
            <span>Thêm EPUB</span>
          </button>
        </div>
      </div>

      <div className={`library-collection library-collection--${viewMode}`}>
        {books.map((book) => (
          <BookCard
            key={book.id}
            book={book}
            viewMode={viewMode}
            isMissing={missingBookIds.has(book.id)}
            onOpen={onOpenBook}
            onRelink={onRelinkBook}
            onRemove={onRemoveBook}
          />
        ))}
      </div>
    </section>
  );
};
