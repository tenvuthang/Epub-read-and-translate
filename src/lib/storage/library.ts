export interface BookEntry {
  id: string;
  filePath: string;
  fileName: string;
  title: string;
  author: string;
  coverDataUrl?: string;
  addedAt: number;
  lastOpenedAt?: number;
}

const LIBRARY_KEY = "epub-reader:library";

function normalizePathKey(filePath: string): string {
  return filePath.trim().replace(/\//g, "\\").toLowerCase();
}

function generateBookId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `book-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getFileNameFromPath(filePath: string): string {
  return filePath.split(/[\\/]/).pop() ?? filePath;
}

export function stripEpubExtension(fileName: string): string {
  return fileName.replace(/\.epub$/i, "").trim() || fileName;
}

export function sortLibrary(entries: BookEntry[]): BookEntry[] {
  return [...entries].sort((a, b) => {
    const timeA = a.lastOpenedAt ?? a.addedAt;
    const timeB = b.lastOpenedAt ?? b.addedAt;
    return timeB - timeA;
  });
}

export function loadLibrary(): BookEntry[] {
  try {
    const raw = localStorage.getItem(LIBRARY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid = parsed.filter(
      (item): item is BookEntry =>
        item &&
        typeof item === "object" &&
        typeof item.id === "string" &&
        typeof item.filePath === "string" &&
        typeof item.title === "string"
    );
    return sortLibrary(valid);
  } catch {
    return [];
  }
}

export function saveLibrary(entries: BookEntry[]): void {
  try {
    localStorage.setItem(LIBRARY_KEY, JSON.stringify(entries));
  } catch {
    // If localStorage quota is exceeded (e.g. many covers), retry stripping oldest cover
    try {
      const trimmed = entries.map((entry, idx) =>
        idx >= 20 ? { ...entry, coverDataUrl: undefined } : entry
      );
      localStorage.setItem(LIBRARY_KEY, JSON.stringify(trimmed));
    } catch {
      // Ignore unrecoverable storage error
    }
  }
}

export function findBookByPath(entries: BookEntry[], filePath: string): BookEntry | undefined {
  const target = normalizePathKey(filePath);
  return entries.find((item) => normalizePathKey(item.filePath) === target);
}

export function upsertBook(
  entries: BookEntry[],
  params: {
    filePath: string;
    title: string;
    author: string;
    coverDataUrl?: string;
    markOpened?: boolean;
  }
): { entries: BookEntry[]; entry: BookEntry } {
  const now = Date.now();
  const fileName = getFileNameFromPath(params.filePath);
  const existing = findBookByPath(entries, params.filePath);

  if (existing) {
    const updated: BookEntry = {
      ...existing,
      filePath: params.filePath,
      fileName,
      title: params.title || existing.title,
      author: params.author || existing.author,
      coverDataUrl: params.coverDataUrl ?? existing.coverDataUrl,
      lastOpenedAt: params.markOpened ? now : existing.lastOpenedAt,
    };
    const next = sortLibrary(entries.map((item) => (item.id === existing.id ? updated : item)));
    return { entries: next, entry: updated };
  }

  const created: BookEntry = {
    id: generateBookId(),
    filePath: params.filePath,
    fileName,
    title: params.title || stripEpubExtension(fileName),
    author: params.author || "Không rõ tác giả",
    coverDataUrl: params.coverDataUrl,
    addedAt: now,
    lastOpenedAt: params.markOpened ? now : undefined,
  };
  return { entries: sortLibrary([created, ...entries]), entry: created };
}

export function relinkBook(
  entries: BookEntry[],
  bookId: string,
  newFilePath: string,
  metadata?: { title?: string; author?: string; coverDataUrl?: string }
): { entries: BookEntry[]; updated?: BookEntry } {
  const fileName = getFileNameFromPath(newFilePath);
  let updated: BookEntry | undefined;
  const next = entries.map((item) => {
    if (item.id !== bookId) return item;
    updated = {
      ...item,
      filePath: newFilePath,
      fileName,
      title: metadata?.title || item.title,
      author: metadata?.author || item.author,
      coverDataUrl: metadata?.coverDataUrl ?? item.coverDataUrl,
    };
    return updated;
  });
  return { entries: sortLibrary(next), updated };
}

export function removeBook(entries: BookEntry[], bookId: string): BookEntry[] {
  return entries.filter((item) => item.id !== bookId);
}
