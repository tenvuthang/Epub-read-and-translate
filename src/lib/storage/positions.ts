/**
 * Reading position persistence (backward-compatible with MVP 0.1 `epub-reader:positions`).
 * Supports lookup by internal `bookId` with automatic fallback to legacy `filePath` key.
 */

const POSITION_KEY = "epub-reader:positions";

function readPositionMap(): Record<string, string> {
  try {
    const parsed = JSON.parse(localStorage.getItem(POSITION_KEY) ?? "{}");
    return parsed && typeof parsed === "object" ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function writePositionMap(map: Record<string, string>): void {
  try {
    localStorage.setItem(POSITION_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function savePosition(key: string, cfi: string): void {
  const stored = readPositionMap();
  stored[key] = cfi;
  writePositionMap(stored);
}

export function loadPosition(bookId: string, legacyFilePath?: string): string | null {
  const stored = readPositionMap();
  if (stored[bookId]) return stored[bookId];
  if (legacyFilePath && stored[legacyFilePath]) {
    // Migrate legacy filePath entry to internal bookId transparently
    stored[bookId] = stored[legacyFilePath];
    writePositionMap(stored);
    return stored[bookId];
  }
  return null;
}

export function removePosition(bookId: string, legacyFilePath?: string): void {
  const stored = readPositionMap();
  let changed = false;
  if (bookId in stored) {
    delete stored[bookId];
    changed = true;
  }
  if (legacyFilePath && legacyFilePath in stored) {
    delete stored[legacyFilePath];
    changed = true;
  }
  if (changed) writePositionMap(stored);
}
