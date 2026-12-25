import { useState, useRef, useCallback, useEffect } from "react";
import { open as openDialog } from "@tauri-apps/plugin-dialog";
import { EpubJsEngine, extractEpubMetadata } from "./lib/reader-engine";
import type {
  ReaderEngine,
  ReaderLocation,
  ReadingSettings,
  TocItem,
} from "./lib/reader-engine";
import {
  applyThemeAttributes,
  DEFAULT_READING_SETTINGS,
  loadPreferences,
  savePreferences,
  type AppPreferences,
  type LibraryViewMode,
  type ThemeId,
} from "./lib/storage/preferences";
import { checkEpubExists, readEpubFile } from "./lib/storage/epubFileAccess";
import {
  findBookByPath,
  getFileNameFromPath,
  loadLibrary,
  relinkBook,
  removeBook,
  saveLibrary,
  stripEpubExtension,
  upsertBook,
  type BookEntry,
} from "./lib/storage/library";
import { loadPosition, removePosition, savePosition } from "./lib/storage/positions";
import {
  addBookmark,
  clearBookmarksForBook,
  loadBookmarks,
  removeBookmark,
  type BookmarkItem,
} from "./lib/storage/bookmarks";
import { findMatchingTocItem, Sidebar } from "./components/Sidebar";
import { Toolbar } from "./components/Toolbar";
import { ErrorBanner } from "./components/ErrorBanner";
import { LibraryView } from "./components/LibraryView";
import { ReaderSettingsPanel } from "./components/ReaderSettingsPanel";
import { ReadingFooter } from "./components/ReadingFooter";
import "./App.css";

type AppStatus =
  | { type: "idle" }
  | { type: "loading" }
  | { type: "open"; bookId: string; title: string; author: string; fileName: string }
  | { type: "error"; message: string };

export default function App() {
  const [status, setStatus] = useState<AppStatus>({ type: "idle" });
  const [toc, setToc] = useState<TocItem[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [readerLocation, setReaderLocation] = useState<ReaderLocation | null>(null);
  const [preferences, setPreferences] = useState<AppPreferences>(() => loadPreferences());
  const [library, setLibrary] = useState<BookEntry[]>(() => loadLibrary());
  const [missingBookIds, setMissingBookIds] = useState<Set<string>>(() => new Set());

  // The engine instance lives in a ref so it doesn't trigger re-renders
  const engineRef = useRef<ReaderEngine | null>(null);
  // The DOM container for EPUB.js rendering
  const containerRef = useRef<HTMLDivElement>(null);
  // Current book position key (internal bookId) for position saving
  const positionKeyRef = useRef<string>("");
  // Keep latest library & reading settings in refs for async handlers
  const libraryRef = useRef<BookEntry[]>(library);
  libraryRef.current = library;
  const readingSettingsRef = useRef<ReadingSettings>(preferences.readingSettings);
  readingSettingsRef.current = preferences.readingSettings;
  // Sequence counter to prevent race condition when opening files concurrently
  const loadSeqRef = useRef<number>(0);
  // Debounce timer for continuous position saving
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    applyThemeAttributes(preferences);
    savePreferences(preferences);
  }, [preferences]);

  // Apply reading settings immediately to active engine whenever they change
  useEffect(() => {
    engineRef.current?.applySettings?.(preferences.readingSettings);
  }, [preferences.readingSettings]);

  const verifyLibraryFiles = useCallback(async (entries: BookEntry[]) => {
    if (entries.length === 0) {
      setMissingBookIds(new Set());
      return;
    }
    const results = await Promise.all(
      entries.map(async (entry) => ({
        id: entry.id,
        exists: await checkEpubExists(entry.filePath),
      }))
    );
    const missing = new Set<string>();
    for (const r of results) {
      if (!r.exists) missing.add(r.id);
    }
    setMissingBookIds(missing);
  }, []);

  // Verify saved library files on initial load without blocking UI
  useEffect(() => {
    void verifyLibraryFiles(libraryRef.current);
  }, [verifyLibraryFiles]);

  const handleChangeAppTheme = useCallback((appTheme: ThemeId) => {
    setPreferences((prev) => ({ ...prev, appTheme }));
  }, []);

  const handleChangeLibraryViewMode = useCallback((libraryViewMode: LibraryViewMode) => {
    setPreferences((prev) => ({ ...prev, libraryViewMode }));
  }, []);

  const handleChangeReadingSettings = useCallback((readingSettings: ReadingSettings) => {
    setPreferences((prev) => ({
      ...prev,
      readingTheme: readingSettings.theme,
      readingSettings,
    }));
  }, []);

  const handleResetReadingSettings = useCallback(() => {
    setPreferences((prev) => ({
      ...prev,
      readingTheme: DEFAULT_READING_SETTINGS.theme,
      readingSettings: { ...DEFAULT_READING_SETTINGS },
    }));
  }, []);

  const flushCurrentPosition = useCallback(() => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (positionKeyRef.current && engineRef.current) {
      const cfi = engineRef.current.getCurrentCfi();
      if (cfi) savePosition(positionKeyRef.current, cfi);
    }
  }, []);

  const scheduleSavePosition = useCallback((positionKey: string, cfi: string) => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = setTimeout(() => {
      saveTimerRef.current = null;
      savePosition(positionKey, cfi);
    }, 400);
  }, []);

  useEffect(() => {
    const handleUnload = () => {
      flushCurrentPosition();
    };
    window.addEventListener("beforeunload", handleUnload);
    window.addEventListener("pagehide", handleUnload);
    return () => {
      window.removeEventListener("beforeunload", handleUnload);
      window.removeEventListener("pagehide", handleUnload);
      flushCurrentPosition();
    };
  }, [flushCurrentPosition]);

  const openBookFromPath = useCallback(
    async (filePath: string, knownBook?: BookEntry) => {
      const currentSeq = ++loadSeqRef.current;
      let localEngine: ReaderEngine | null = null;

      try {
        setStatus({ type: "loading" });
        setSettingsOpen(false);
        setReaderLocation(null);

        // Save position for the previously open book
        flushCurrentPosition();

        // Destroy previous active engine
        engineRef.current?.destroy();
        engineRef.current = null;
        positionKeyRef.current = "";
        setToc([]);
        setBookmarks([]);

        // Verify file exists before attempting to read
        const exists = await checkEpubExists(filePath);
        if (currentSeq !== loadSeqRef.current) return;

        if (!exists) {
          if (knownBook) {
            setMissingBookIds((prev) => new Set(prev).add(knownBook.id));
          }
          throw new Error(
            'Không tìm thấy file EPUB gốc. File có thể đã bị di chuyển, đổi tên hoặc xóa. Hãy dùng nút "Liên kết lại" trong thư viện.'
          );
        }

        // Read file bytes via thin Rust command (works across app restarts)
        const buffer = await readEpubFile(filePath);
        if (currentSeq !== loadSeqRef.current) return;

        if (!containerRef.current) {
          throw new Error("Lỗi nội bộ: không tìm thấy vùng hiển thị.");
        }

        // Clear previous container content
        containerRef.current.innerHTML = "";

        // Resolve existing book entry & restore saved CFI (backward-compatible with filePath key)
        const existingEntry = knownBook ?? findBookByPath(libraryRef.current, filePath);
        const savedCfi = existingEntry
          ? loadPosition(existingEntry.id, existingEntry.filePath)
          : loadPosition(filePath);

        localEngine = new EpubJsEngine();
        // Pre-configure reading settings so the first mounted iframe renders with the active theme/typography
        localEngine.applySettings?.(readingSettingsRef.current);

        const tocItems = await localEngine.open(
          buffer,
          containerRef.current,
          savedCfi ?? undefined
        );

        if (currentSeq !== loadSeqRef.current) {
          localEngine.destroy();
          return;
        }

        const fileName = getFileNameFromPath(filePath);
        const metadata = localEngine.getMetadata?.();
        const title = metadata?.title?.trim() || stripEpubExtension(fileName);
        const author = metadata?.author?.trim() || "Không rõ tác giả";

        const { entries: nextLibrary, entry: savedEntry } = upsertBook(libraryRef.current, {
          filePath,
          title,
          author,
          coverDataUrl: metadata?.coverDataUrl,
          markOpened: true,
        });
        saveLibrary(nextLibrary);
        setLibrary(nextLibrary);
        setMissingBookIds((prev) => {
          if (!prev.has(savedEntry.id)) return prev;
          const next = new Set(prev);
          next.delete(savedEntry.id);
          return next;
        });

        engineRef.current = localEngine;
        positionKeyRef.current = savedEntry.id;

        localEngine.onLocationChange?.((cfi) => {
          scheduleSavePosition(savedEntry.id, cfi);
        });
        localEngine.onReaderLocationChange?.((loc) => {
          setReaderLocation(loc);
        });
        // Re-apply latest settings in case user changed anything while book was loading
        localEngine.applySettings?.(readingSettingsRef.current);

        setToc(tocItems);
        setBookmarks(loadBookmarks(savedEntry.id));

        if (currentSeq === loadSeqRef.current) {
          setStatus({
            type: "open",
            bookId: savedEntry.id,
            title: savedEntry.title,
            author: savedEntry.author,
            fileName: savedEntry.fileName,
          });
        }
      } catch (err: unknown) {
        if (currentSeq === loadSeqRef.current) {
          if (localEngine) {
            localEngine.destroy();
          }
          engineRef.current?.destroy();
          engineRef.current = null;
          positionKeyRef.current = "";
          setReaderLocation(null);
          setToc([]);
          setBookmarks([]);
          const msg =
            err instanceof Error
              ? err.message
              : typeof err === "string"
                ? err
                : "Không thể mở file. Có thể file không phải EPUB hợp lệ hoặc bị hỏng.";
          setStatus({ type: "error", message: msg });
        }
      } finally {
        if (currentSeq === loadSeqRef.current) {
          setStatus((prev) => (prev.type === "loading" ? { type: "idle" } : prev));
        }
      }
    },
    [flushCurrentPosition, scheduleSavePosition]
  );

  const handleOpenEpub = useCallback(async () => {
    const selected = await openDialog({
      multiple: false,
      filters: [{ name: "EPUB", extensions: ["epub"] }],
    });

    if (!selected || typeof selected !== "string") return;
    await openBookFromPath(selected);
  }, [openBookFromPath]);

  const handleOpenBookFromLibrary = useCallback(
    (book: BookEntry) => {
      void openBookFromPath(book.filePath, book);
    },
    [openBookFromPath]
  );

  const handleBackToLibrary = useCallback(() => {
    ++loadSeqRef.current;
    flushCurrentPosition();
    engineRef.current?.destroy();
    engineRef.current = null;
    positionKeyRef.current = "";
    setSettingsOpen(false);
    setReaderLocation(null);
    setToc([]);
    setBookmarks([]);
    setStatus({ type: "idle" });
    void verifyLibraryFiles(libraryRef.current);
  }, [flushCurrentPosition, verifyLibraryFiles]);

  const handleRelinkBook = useCallback(async (book: BookEntry) => {
    const selected = await openDialog({
      multiple: false,
      filters: [{ name: "EPUB", extensions: ["epub"] }],
    });

    if (!selected || typeof selected !== "string") return;

    try {
      const buffer = await readEpubFile(selected);
      const fileName = getFileNameFromPath(selected);
      const metadata = await extractEpubMetadata(buffer, fileName);

      const { entries: nextLibrary } = relinkBook(libraryRef.current, book.id, selected, {
        title: metadata.title || book.title,
        author: metadata.author || book.author,
        coverDataUrl: metadata.coverDataUrl ?? book.coverDataUrl,
      });
      saveLibrary(nextLibrary);
      setLibrary(nextLibrary);
      setMissingBookIds((prev) => {
        const next = new Set(prev);
        next.delete(book.id);
        return next;
      });
      setStatus((prev) => (prev.type === "error" ? { type: "idle" } : prev));
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : typeof err === "string"
            ? err
            : "Không thể liên kết file. File đã chọn không phải EPUB hợp lệ.";
      setStatus({ type: "error", message: msg });
    }
  }, []);

  const handleRemoveBook = useCallback((book: BookEntry) => {
    const nextLibrary = removeBook(libraryRef.current, book.id);
    saveLibrary(nextLibrary);
    setLibrary(nextLibrary);
    removePosition(book.id, book.filePath);
    clearBookmarksForBook(book.id);
    setMissingBookIds((prev) => {
      if (!prev.has(book.id)) return prev;
      const next = new Set(prev);
      next.delete(book.id);
      return next;
    });
  }, []);

  const handleNavigate = useCallback((href: string) => {
    engineRef.current?.goTo(href).catch(() => {
      setStatus((prev) =>
        prev.type === "open"
          ? prev
          : { type: "error", message: "Không thể chuyển tới chương này." }
      );
    });
  }, []);

  const handlePrevChapter = useCallback(() => {
    engineRef.current?.prev().catch(() => {
      // Ignore boundary errors
    });
  }, []);

  const handleNextChapter = useCallback(() => {
    engineRef.current?.next().catch(() => {
      // Ignore boundary errors
    });
  }, []);

  const handleToggleBookmark = useCallback(() => {
    if (status.type !== "open") return;
    const cfi = engineRef.current?.getCurrentCfi() ?? readerLocation?.cfi;
    if (!cfi) return;

    const existing = bookmarks.find((bm) => bm.cfi === cfi);
    if (existing) {
      setBookmarks(removeBookmark(status.bookId, existing.id));
      return;
    }

    const matchedToc = findMatchingTocItem(toc, readerLocation?.href);
    const chapterLabel = matchedToc?.label ?? status.title;
    setBookmarks(
      addBookmark(status.bookId, {
        cfi,
        chapterLabel,
        percentage: readerLocation?.percentage,
      })
    );
  }, [status, readerLocation, bookmarks, toc]);

  const handleRemoveBookmark = useCallback(
    (bookmarkId: string) => {
      if (status.type !== "open") return;
      setBookmarks(removeBookmark(status.bookId, bookmarkId));
    },
    [status]
  );

  const handleDismissError = useCallback(() => {
    setStatus({ type: "idle" });
  }, []);

  const isOpen = status.type === "open";
  const isLoading = status.type === "loading";
  const currentCfi = readerLocation?.cfi ?? null;
  const isCurrentBookmarked = Boolean(
    isOpen && currentCfi && bookmarks.some((bm) => bm.cfi === currentCfi)
  );

  // EPUB.js only listens to window resize, not sidebar layout changes.
  // Notify it after layout settles when toggling the TOC sidebar so views expand/reflow cleanly.
  useEffect(() => {
    if (!isOpen) return;
    const rafId = requestAnimationFrame(() => {
      window.dispatchEvent(new Event("resize"));
    });
    return () => cancelAnimationFrame(rafId);
  }, [sidebarOpen, isOpen]);

  return (
    <div className="app-shell">
      <Toolbar
        isBookOpen={isOpen}
        isLoading={isLoading}
        bookTitle={isOpen ? status.title : undefined}
        bookAuthor={isOpen ? status.author : undefined}
        fileName={isOpen ? status.fileName : undefined}
        sidebarOpen={sidebarOpen}
        settingsOpen={settingsOpen}
        isCurrentBookmarked={isCurrentBookmarked}
        appTheme={preferences.appTheme}
        onBackToLibrary={handleBackToLibrary}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        onToggleBookmark={handleToggleBookmark}
        onToggleSettings={() => setSettingsOpen((v) => !v)}
        onOpenEpub={handleOpenEpub}
        onChangeAppTheme={handleChangeAppTheme}
      />

      {status.type === "error" && (
        <ErrorBanner message={status.message} onDismiss={handleDismissError} />
      )}

      <main className="main-area">
        {isOpen && sidebarOpen && (
          <Sidebar
            toc={toc}
            bookmarks={bookmarks}
            onNavigate={handleNavigate}
            onRemoveBookmark={handleRemoveBookmark}
            currentHref={readerLocation?.href}
          />
        )}

        <div className="reader-wrapper">
          {/* EPUB.js mounts here (kept in layout flow so dimensions are valid during open/restore) */}
          <div
            ref={containerRef}
            className="epub-host"
            style={{ visibility: isOpen ? "visible" : "hidden" }}
          />

          {isOpen && settingsOpen && (
            <ReaderSettingsPanel
              settings={preferences.readingSettings}
              onChange={handleChangeReadingSettings}
              onReset={handleResetReadingSettings}
              onClose={() => setSettingsOpen(false)}
            />
          )}

          {isOpen && (
            <ReadingFooter
              percentage={readerLocation?.percentage}
              onPrevChapter={handlePrevChapter}
              onNextChapter={handleNextChapter}
            />
          )}

          {!isOpen && (
            <LibraryView
              books={library}
              missingBookIds={missingBookIds}
              viewMode={preferences.libraryViewMode}
              isLoading={isLoading}
              onChangeViewMode={handleChangeLibraryViewMode}
              onAddEpub={handleOpenEpub}
              onOpenBook={handleOpenBookFromLibrary}
              onRelinkBook={handleRelinkBook}
              onRemoveBook={handleRemoveBook}
            />
          )}
        </div>
      </main>
    </div>
  );
}
