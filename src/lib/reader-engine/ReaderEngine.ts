/**
 * ReaderEngine interface (ADR-004)
 * UI components must use ONLY this interface — never import epubjs directly.
 */

export type ReadingThemeId = "paper" | "sepia" | "dark";
export type ReadingFontFamily = "original" | "serif" | "sans" | "mono";
export type ReadingContentWidth = "narrow" | "medium" | "wide" | "full";

export interface ReadingSettings {
  theme: ReadingThemeId;
  fontFamily: ReadingFontFamily;
  fontSize: number;
  lineHeight: number;
  contentWidth: ReadingContentWidth;
}

export interface ReaderLocation {
  cfi: string;
  href?: string;
  percentage?: number;
}

export interface TocItem {
  id: string;
  label: string;
  href: string;
  subitems?: TocItem[];
}

export interface BookMetadata {
  title: string;
  author: string;
  coverDataUrl?: string;
}

export interface ReaderEngine {
  /**
   * Open an EPUB from raw bytes and render into the given DOM element.
   * Optionally restores an initial CFI location.
   * Returns the table of contents.
   */
  open(
    data: ArrayBuffer,
    container: HTMLElement,
    initialLocation?: string
  ): Promise<TocItem[]>;

  /** Subscribe to location changes (CFI) while reading (MVP 0.1 compatible) */
  onLocationChange?(callback: ((cfi: string) => void) | null): void;

  /** Subscribe to detailed reader location changes (CFI, href, percentage) */
  onReaderLocationChange?(callback: ((loc: ReaderLocation) => void) | null): void;

  /** Apply reading settings (theme, font, size, line height, content width) */
  applySettings?(settings: ReadingSettings): void;

  /** Navigate to the next section/spine item */
  next(): Promise<void>;

  /** Navigate to the previous section/spine item */
  prev(): Promise<void>;

  /** Navigate to a location by CFI or href */
  goTo(target: string): Promise<void>;

  /** Get the current CFI location string (for saving progress) */
  getCurrentCfi(): string | null;

  /** Get the table of contents */
  getToc(): TocItem[];

  /** Get book metadata (title, author, cover thumbnail) if loaded */
  getMetadata?(): BookMetadata | null;

  /** Clean up resources */
  destroy(): void;
}
