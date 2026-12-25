export interface BookmarkItem {
  id: string;
  bookId: string;
  cfi: string;
  chapterLabel: string;
  percentage?: number;
  createdAt: number;
}

const BOOKMARKS_KEY = "epub-reader:bookmarks";

type BookmarkMap = Record<string, BookmarkItem[]>;

function generateBookmarkId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `bm-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function readAllBookmarks(): BookmarkMap {
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as BookmarkMap) : {};
  } catch {
    return {};
  }
}

function writeAllBookmarks(map: BookmarkMap): void {
  try {
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function loadBookmarks(bookId: string): BookmarkItem[] {
  const all = readAllBookmarks();
  const list = all[bookId];
  if (!Array.isArray(list)) return [];
  return list
    .filter(
      (item): item is BookmarkItem =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof item.id === "string" &&
        typeof item.cfi === "string" &&
        item.bookId === bookId
    )
    .sort((a, b) => b.createdAt - a.createdAt);
}

export function addBookmark(
  bookId: string,
  params: { cfi: string; chapterLabel: string; percentage?: number }
): BookmarkItem[] {
  const all = readAllBookmarks();
  const current = loadBookmarks(bookId);

  // Avoid duplicate bookmark at the exact same CFI for this book
  const existing = current.find((item) => item.cfi === params.cfi);
  if (existing) {
    return current;
  }

  const created: BookmarkItem = {
    id: generateBookmarkId(),
    bookId,
    cfi: params.cfi,
    chapterLabel: params.chapterLabel.trim() || "Vị trí đã đánh dấu",
    percentage:
      typeof params.percentage === "number" && Number.isFinite(params.percentage)
        ? Math.min(100, Math.max(0, Math.round(params.percentage)))
        : undefined,
    createdAt: Date.now(),
  };

  const next = [created, ...current];
  all[bookId] = next;
  writeAllBookmarks(all);
  return next;
}

export function removeBookmark(bookId: string, bookmarkId: string): BookmarkItem[] {
  const all = readAllBookmarks();
  const next = loadBookmarks(bookId).filter((item) => item.id !== bookmarkId);
  if (next.length > 0) {
    all[bookId] = next;
  } else {
    delete all[bookId];
  }
  writeAllBookmarks(all);
  return next;
}

export function clearBookmarksForBook(bookId: string): void {
  const all = readAllBookmarks();
  if (bookId in all) {
    delete all[bookId];
    writeAllBookmarks(all);
  }
}
