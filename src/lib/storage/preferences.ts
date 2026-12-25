import type {
  ReadingContentWidth,
  ReadingFontFamily,
  ReadingSettings,
} from "../reader-engine";

export type ThemeId = "paper" | "sepia" | "dark";
export type LibraryViewMode = "grid" | "list";

export interface AppPreferences {
  appTheme: ThemeId;
  readingTheme: ThemeId;
  libraryViewMode: LibraryViewMode;
  readingSettings: ReadingSettings;
}

const PREFERENCES_KEY = "epub-reader:preferences";
const VALID_THEMES: ReadonlySet<string> = new Set<ThemeId>(["paper", "sepia", "dark"]);
const VALID_VIEW_MODES: ReadonlySet<string> = new Set<LibraryViewMode>(["grid", "list"]);
const VALID_FONTS: ReadonlySet<string> = new Set<ReadingFontFamily>([
  "original",
  "serif",
  "sans",
  "mono",
]);
const VALID_WIDTHS: ReadonlySet<string> = new Set<ReadingContentWidth>([
  "narrow",
  "medium",
  "wide",
  "full",
]);

export const DEFAULT_READING_SETTINGS: ReadingSettings = {
  theme: "dark",
  fontFamily: "original",
  fontSize: 18,
  lineHeight: 1.65,
  contentWidth: "medium",
};

export const DEFAULT_PREFERENCES: AppPreferences = {
  appTheme: "dark",
  readingTheme: "dark",
  libraryViewMode: "grid",
  readingSettings: { ...DEFAULT_READING_SETTINGS },
};

function isThemeId(value: unknown): value is ThemeId {
  return typeof value === "string" && VALID_THEMES.has(value);
}

function isLibraryViewMode(value: unknown): value is LibraryViewMode {
  return typeof value === "string" && VALID_VIEW_MODES.has(value);
}

function isFontFamily(value: unknown): value is ReadingFontFamily {
  return typeof value === "string" && VALID_FONTS.has(value);
}

function isContentWidth(value: unknown): value is ReadingContentWidth {
  return typeof value === "string" && VALID_WIDTHS.has(value);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function loadPreferences(): AppPreferences {
  try {
    const raw = localStorage.getItem(PREFERENCES_KEY);
    if (!raw) return { ...DEFAULT_PREFERENCES, readingSettings: { ...DEFAULT_READING_SETTINGS } };

    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const rawReading =
      parsed.readingSettings && typeof parsed.readingSettings === "object"
        ? (parsed.readingSettings as Record<string, unknown>)
        : {};

    const readingTheme = isThemeId(rawReading.theme)
      ? rawReading.theme
      : isThemeId(parsed.readingTheme)
        ? parsed.readingTheme
        : DEFAULT_PREFERENCES.readingTheme;

    const fontSize =
      typeof rawReading.fontSize === "number" && Number.isFinite(rawReading.fontSize)
        ? clamp(Math.round(rawReading.fontSize), 14, 28)
        : DEFAULT_READING_SETTINGS.fontSize;

    const lineHeight =
      typeof rawReading.lineHeight === "number" && Number.isFinite(rawReading.lineHeight)
        ? Math.round(clamp(rawReading.lineHeight, 1.3, 2.2) * 100) / 100
        : DEFAULT_READING_SETTINGS.lineHeight;

    const readingSettings: ReadingSettings = {
      theme: readingTheme,
      fontFamily: isFontFamily(rawReading.fontFamily)
        ? rawReading.fontFamily
        : DEFAULT_READING_SETTINGS.fontFamily,
      fontSize,
      lineHeight,
      contentWidth: isContentWidth(rawReading.contentWidth)
        ? rawReading.contentWidth
        : DEFAULT_READING_SETTINGS.contentWidth,
    };

    return {
      appTheme: isThemeId(parsed.appTheme) ? parsed.appTheme : DEFAULT_PREFERENCES.appTheme,
      readingTheme,
      libraryViewMode: isLibraryViewMode(parsed.libraryViewMode)
        ? parsed.libraryViewMode
        : DEFAULT_PREFERENCES.libraryViewMode,
      readingSettings,
    };
  } catch {
    return { ...DEFAULT_PREFERENCES, readingSettings: { ...DEFAULT_READING_SETTINGS } };
  }
}

export function savePreferences(prefs: AppPreferences): void {
  try {
    localStorage.setItem(PREFERENCES_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function applyThemeAttributes(prefs: AppPreferences): void {
  const root = document.documentElement;
  root.dataset.appTheme = prefs.appTheme;
  root.dataset.readingTheme = prefs.readingSettings.theme;
}
