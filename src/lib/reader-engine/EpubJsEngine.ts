/**
 * EpubJsEngine — EPUB.js implementation of ReaderEngine (ADR-004).
 *
 * This is the ONLY file that imports epubjs.
 * All UI components interact via the ReaderEngine interface.
 */
import ePub, { Book, Rendition, NavItem } from "epubjs";
import type {
  BookMetadata,
  ReaderEngine,
  ReaderLocation,
  ReadingContentWidth,
  ReadingFontFamily,
  ReadingSettings,
  ReadingThemeId,
  TocItem,
} from "./ReaderEngine";

const THEME_PALETTES: Record<
  ReadingThemeId,
  { bg: string; fg: string; link: string; border: string; colorScheme: string }
> = {
  paper: {
    bg: "#ffffff",
    fg: "#1c1917",
    link: "#b45309",
    border: "#e5e5e0",
    colorScheme: "light",
  },
  sepia: {
    bg: "#fbf7ee",
    fg: "#292524",
    link: "#92400e",
    border: "#dfd3bd",
    colorScheme: "light",
  },
  dark: {
    bg: "#1a1b1e",
    fg: "#d6d3d1",
    link: "#cba6f7",
    border: "#2e3142",
    colorScheme: "dark",
  },
};

const FONT_FAMILIES: Record<ReadingFontFamily, string | null> = {
  original: null,
  serif: 'Georgia, Cambria, "Times New Roman", Times, serif',
  sans: '"Segoe UI Variable", "Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, sans-serif',
  mono: '"Cascadia Mono", Consolas, "Courier New", monospace',
};

const CONTENT_WIDTHS: Record<ReadingContentWidth, string> = {
  narrow: "620px",
  medium: "740px",
  wide: "900px",
  full: "100%",
};

const THEME_STYLE_ELEMENT_ID = "epub-reader-theme-style";

function buildReadingCss(settings: ReadingSettings): string {
  const palette = THEME_PALETTES[settings.theme] ?? THEME_PALETTES.dark;
  const fontStack = FONT_FAMILIES[settings.fontFamily];
  const maxWidth = CONTENT_WIDTHS[settings.contentWidth] ?? CONTENT_WIDTHS.medium;
  const horizontalPad = settings.contentWidth === "full" ? "clamp(16px, 3vw, 36px)" : "clamp(16px, 4vw, 48px)";

  const fontRule = fontStack
    ? `body, p, div, li, blockquote, dd, dt, td, th, h1, h2, h3, h4, h5, h6 { font-family: ${fontStack} !important; }`
    : "";

  return `
    html {
      color-scheme: ${palette.colorScheme} !important;
      background-color: ${palette.bg} !important;
      color: ${palette.fg} !important;
    }
    body {
      background-color: ${palette.bg} !important;
      color: ${palette.fg} !important;
      max-width: min(100%, ${maxWidth}) !important;
      margin-left: auto !important;
      margin-right: auto !important;
      padding-left: ${horizontalPad} !important;
      padding-right: ${horizontalPad} !important;
      padding-top: 20px !important;
      padding-bottom: 24px !important;
      box-sizing: border-box !important;
      font-size: ${settings.fontSize}px !important;
      line-height: ${settings.lineHeight} !important;
      overflow-wrap: break-word !important;
    }
    ${fontRule}
    p, li, blockquote, dd, dt {
      font-size: ${settings.fontSize}px !important;
      line-height: ${settings.lineHeight} !important;
    }
    body, p, div, span, li, blockquote, dd, dt, td, th, h1, h2, h3, h4, h5, h6, section, article {
      color: ${palette.fg} !important;
      background-color: transparent !important;
    }
    a, a * {
      color: ${palette.link} !important;
    }
    hr {
      border-color: ${palette.border} !important;
    }
    img, svg, video, canvas {
      max-width: 100% !important;
      height: auto !important;
      background-color: transparent !important;
    }
  `;
}

function injectStyleIntoDocument(doc: Document | undefined, css: string): void {
  if (!doc) return;
  const head = doc.head || doc.documentElement;
  if (!head) return;
  let styleEl = doc.getElementById(THEME_STYLE_ELEMENT_ID) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = doc.createElement("style");
    styleEl.id = THEME_STYLE_ELEMENT_ID;
    head.appendChild(styleEl);
  }
  if (styleEl.textContent !== css) {
    styleEl.textContent = css;
  }
}

function assertZipMagicBytes(data: ArrayBuffer): void {
  if (data.byteLength < 4) {
    throw new Error("File không phải EPUB hợp lệ");
  }
  const header = new Uint8Array(data, 0, 4);
  if (
    header[0] !== 0x50 ||
    header[1] !== 0x4b ||
    header[2] !== 0x03 ||
    header[3] !== 0x04
  ) {
    throw new Error("File không phải EPUB hợp lệ");
  }
}

async function compressCoverUrlToDataUrl(coverUrl: string): Promise<string | undefined> {
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Cover load failed"));
      el.src = coverUrl;
    });

    const maxWidth = 240;
    const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL("image/jpeg", 0.78);
  } catch {
    return undefined;
  } finally {
    if (coverUrl.startsWith("blob:")) {
      URL.revokeObjectURL(coverUrl);
    }
  }
}

async function readBookMetadata(
  book: Book,
  fallbackTitle?: string
): Promise<BookMetadata> {
  let title = "";
  let author = "";
  try {
    const meta = await book.loaded.metadata;
    title = meta?.title?.trim() ?? "";
    author = meta?.creator?.trim() ?? "";
  } catch {
    // Fallback below
  }

  let coverDataUrl: string | undefined;
  try {
    const coverUrl = await book.coverUrl();
    if (coverUrl) {
      coverDataUrl = await compressCoverUrlToDataUrl(coverUrl);
    }
  } catch {
    coverDataUrl = undefined;
  }

  return {
    title: title || fallbackTitle || "",
    author: author || "Không rõ tác giả",
    coverDataUrl,
  };
}

/**
 * Extract lightweight BookMetadata (title, author, compressed cover) from an EPUB buffer
 * without mounting a full rendition. Keeps epubjs encapsulated in reader-engine (ADR-004).
 */
export async function extractEpubMetadata(
  data: ArrayBuffer,
  fallbackFileName: string
): Promise<BookMetadata> {
  assertZipMagicBytes(data);
  const fallbackTitle = fallbackFileName.replace(/\.epub$/i, "").trim() || fallbackFileName;
  const book = ePub(data);

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error("Không đọc được metadata EPUB (quá thời gian chờ)"));
    }, 15000);
  });

  try {
    return await Promise.race([
      (async () => {
        await book.ready;
        return await readBookMetadata(book, fallbackTitle);
      })(),
      timeoutPromise,
    ]);
  } finally {
    if (timer) clearTimeout(timer);
    try {
      book.destroy();
    } catch {
      // ignore destroy errors
    }
  }
}

function mapNavItems(items: NavItem[]): TocItem[] {
  return items.map((item) => ({
    id: item.id,
    label: item.label ? item.label.trim() : "(không có tên)",
    href: item.href,
    subitems:
      item.subitems && item.subitems.length > 0
        ? mapNavItems(item.subitems)
        : undefined,
  }));
}

export class EpubJsEngine implements ReaderEngine {
  private book: Book | null = null;
  private rendition: Rendition | null = null;
  private toc: TocItem[] = [];
  private metadata: BookMetadata | null = null;
  private currentCfi: string | null = null;
  private currentHref: string | undefined = undefined;
  private currentSpineIndex: number | null = null;
  private goToSeq = 0;
  private settingsSeq = 0;
  private currentSettings: ReadingSettings | null = null;
  private locationChangeCallback: ((cfi: string) => void) | null = null;
  private readerLocationCallback: ((loc: ReaderLocation) => void) | null = null;
  private locationsReady = false;
  private destroyed = false;

  onLocationChange(callback: ((cfi: string) => void) | null): void {
    this.locationChangeCallback = callback;
  }

  onReaderLocationChange(callback: ((loc: ReaderLocation) => void) | null): void {
    this.readerLocationCallback = callback;
  }

  private computePercentage(cfi: string, spineIndex?: number): number | undefined {
    const book = this.book;
    if (!book) return undefined;

    if (this.locationsReady && book.locations && book.locations.length() > 0) {
      try {
        const raw = book.locations.percentageFromCfi(cfi);
        if (typeof raw === "number" && Number.isFinite(raw)) {
          return Math.min(100, Math.max(0, Math.round(raw * 1000) / 10));
        }
      } catch {
        // Fallback below
      }
    }

    if (typeof spineIndex === "number") {
      const spineItems = (book.spine as unknown as { items?: unknown[] })?.items;
      const total = Array.isArray(spineItems) ? spineItems.length : 0;
      if (total > 1) {
        return Math.min(100, Math.max(0, Math.round((spineIndex / (total - 1)) * 1000) / 10));
      }
      if (total === 1) return 100;
    }

    return undefined;
  }

  private emitLocation(cfi: string, href?: string, spineIndex?: number): void {
    this.currentCfi = cfi;
    if (href) this.currentHref = href;
    if (typeof spineIndex === "number") this.currentSpineIndex = spineIndex;

    this.locationChangeCallback?.(cfi);
    this.readerLocationCallback?.({
      cfi,
      href: this.currentHref,
      percentage: this.computePercentage(cfi, this.currentSpineIndex ?? undefined),
    });
  }

  applySettings(settings: ReadingSettings): void {
    const prev = this.currentSettings;
    this.currentSettings = { ...settings };

    if (!this.rendition) return;

    const css = buildReadingCss(settings);
    const layoutChanged =
      !prev ||
      prev.fontSize !== settings.fontSize ||
      prev.lineHeight !== settings.lineHeight ||
      prev.fontFamily !== settings.fontFamily ||
      prev.contentWidth !== settings.contentWidth;

    const anchorCfi = this.currentCfi;
    const seq = ++this.settingsSeq;

    const contentsList =
      (this.rendition.getContents() as unknown as Array<{
        document?: Document;
        expand?: () => void;
      }>) ?? [];

    for (const content of contentsList) {
      injectStyleIntoDocument(content?.document, css);
      if (layoutChanged) {
        try {
          content.expand?.();
        } catch {
          // ignore
        }
      }
    }

    if (layoutChanged && anchorCfi) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (seq !== this.settingsSeq || this.destroyed || !this.rendition) return;
          for (const content of contentsList) {
            try {
              content.expand?.();
            } catch {
              // ignore
            }
          }
          void this.rendition.display(anchorCfi).catch(() => {
            // ignore restore error
          });
        });
      });
    }
  }

  async open(
    data: ArrayBuffer,
    container: HTMLElement,
    initialLocation?: string
  ): Promise<TocItem[]> {
    // Clean up any previous book
    this.destroy();
    this.destroyed = false;

    // 1. Kiểm tra 4 byte đầu (PK zip magic bytes: 0x50 0x4B 0x03 0x04)
    assertZipMagicBytes(data);

    const book = ePub(data);
    this.book = book;

    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(new Error("Không đọc được file EPUB (quá thời gian chờ)"));
      }, 20000);
    });

    const openPromise = (async () => {
      // Wait for book metadata and navigation to load
      await book.ready;
      await book.loaded.navigation;
      this.metadata = await readBookMetadata(book);

      // Map TOC
      const nav = book.navigation;
      this.toc = nav?.toc ? mapNavItems(nav.toc) : [];

      // Inject Reading Theme & typography BEFORE section serialization so EPUB.js measures
      // the exact final height on its very first expand() (prevents 350ms scroll bounce-back on prepend).
      (
        book.spine as unknown as {
          hooks?: { content?: { register: (fn: (doc: Document) => void) => void } };
        }
      ).hooks?.content?.register((doc: Document) => {
        if (this.currentSettings) {
          injectStyleIntoDocument(doc, buildReadingCss(this.currentSettings));
        }
      });

      // Create rendition: scrolled continuous mode (ADR-007)
      this.rendition = book.renderTo(container, {
        width: "100%",
        height: "100%",
        flow: "scrolled",
        manager: "continuous",
        spread: "none",
      });

      // Safety net: ensure style is present if any section bypassed spine serialization hook
      this.rendition.hooks.content.register((contents: { document?: Document }) => {
        if (this.currentSettings) {
          injectStyleIntoDocument(contents?.document, buildReadingCss(this.currentSettings));
        }
      });

      // Track location changes for CFI persistence, TOC highlight & reading progress
      this.rendition.on(
        "relocated",
        (location: { start?: { cfi?: string; href?: string; index?: number } }) => {
          const cfi = location?.start?.cfi;
          if (cfi) {
            this.emitLocation(cfi, location?.start?.href, location?.start?.index);
          }
        }
      );

      let restored = false;
      if (initialLocation && initialLocation.startsWith("epubcfi(")) {
        try {
          await this.rendition.display(initialLocation);
          const contents = this.rendition.getContents() as unknown as Array<unknown>;
          if (Array.isArray(contents) && contents.length > 0) {
            restored = true;
            await this.realignAfterImagesLoadOnce(initialLocation, ++this.goToSeq);
          }
        } catch {
          restored = false;
        }
      }

      if (!restored) {
        await this.rendition.display();
      }

      // Generate locations asynchronously in the background for accurate percentage progress
      void book.locations
        .generate(1600)
        .then(() => {
          if (this.destroyed || this.book !== book) return;
          this.locationsReady = true;
          if (this.currentCfi) {
            this.emitLocation(
              this.currentCfi,
              this.currentHref,
              this.currentSpineIndex ?? undefined
            );
          }
        })
        .catch(() => {
          // Ignore locations generation failures; spine fallback remains active
        });

      return this.toc;
    })();

    try {
      return await Promise.race([openPromise, timeoutPromise]);
    } catch (err) {
      this.destroy();
      throw err;
    } finally {
      if (timer) {
        clearTimeout(timer);
      }
    }
  }

  async next(): Promise<void> {
    if (!this.rendition || !this.book) return;
    if (typeof this.currentSpineIndex === "number") {
      const nextItem = this.book.spine.get(this.currentSpineIndex + 1) as
        | { href?: string }
        | undefined;
      if (nextItem?.href) {
        await this.goTo(nextItem.href);
        return;
      }
    }
    await this.rendition.next();
  }

  async prev(): Promise<void> {
    if (!this.rendition || !this.book) return;
    if (typeof this.currentSpineIndex === "number" && this.currentSpineIndex > 0) {
      const prevItem = this.book.spine.get(this.currentSpineIndex - 1) as
        | { href?: string }
        | undefined;
      if (prevItem?.href) {
        await this.goTo(prevItem.href);
        return;
      }
    }
    await this.rendition.prev();
  }

  async goTo(target: string): Promise<void> {
    if (!this.rendition) return;

    const seq = ++this.goToSeq;
    await this.rendition.display(target);

    if (seq !== this.goToSeq || !this.rendition) return;
    await this.realignAfterImagesLoadOnce(target, seq);
  }

  /**
   * Chờ ảnh trong các section đang hiển thị tải xong (kèm timeout an toàn),
   * cập nhật lại kích thước view rồi căn chỉnh về mục tiêu tối đa MỘT lần.
   */
  private async realignAfterImagesLoadOnce(
    target: string,
    seq: number
  ): Promise<void> {
    if (!this.rendition || seq !== this.goToSeq) return;

    const contentsList =
      (this.rendition.getContents() as unknown as Array<{
        document?: Document;
        expand?: () => void;
      }>) ?? [];

    const pendingImages: HTMLImageElement[] = [];
    for (const content of contentsList) {
      const imgs = content?.document?.querySelectorAll("img");
      if (imgs) {
        imgs.forEach((img) => {
          if (!img.complete) {
            pendingImages.push(img);
          }
        });
      }
    }

    if (pendingImages.length > 0) {
      await Promise.race([
        Promise.all(
          pendingImages.map(
            (img) =>
              new Promise<void>((resolve) => {
                const done = () => {
                  img.removeEventListener("load", done);
                  img.removeEventListener("error", done);
                  resolve();
                };
                img.addEventListener("load", done, { once: true });
                img.addEventListener("error", done, { once: true });
              })
          )
        ),
        new Promise<void>((resolve) => setTimeout(resolve, 1500)),
      ]);
    }

    if (!this.rendition || seq !== this.goToSeq) return;

    // Kích hoạt expand() trên các contents để IframeView cập nhật chiều cao thật sau khi ảnh tải xong
    for (const content of contentsList) {
      try {
        content.expand?.();
      } catch (_) {
        // ignore
      }
    }

    // Nhường 2 nhịp animation frame để ResizeObserver và DOM hoàn tất reflow
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    );

    if (!this.rendition || seq !== this.goToSeq) return;

    // Căn chỉnh lại về mục tiêu đúng 1 lần (lúc này section đã nằm trong manager.views nên sẽ nhảy thẳng tới đầu chương)
    await this.rendition.display(target);
  }

  getCurrentCfi(): string | null {
    return this.currentCfi;
  }

  getToc(): TocItem[] {
    return this.toc;
  }

  getMetadata(): BookMetadata | null {
    return this.metadata;
  }

  destroy(): void {
    this.destroyed = true;
    this.locationsReady = false;
    try {
      this.rendition?.destroy();
    } catch (_) {
      // ignore destroy errors
    }
    try {
      this.book?.destroy();
    } catch (_) {
      // ignore destroy errors
    }
    this.book = null;
    this.rendition = null;
    this.toc = [];
    this.metadata = null;
    this.currentCfi = null;
    this.currentHref = undefined;
    this.currentSpineIndex = null;
    this.locationChangeCallback = null;
    this.readerLocationCallback = null;
  }
}
