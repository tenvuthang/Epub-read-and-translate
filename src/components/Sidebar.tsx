import React, { useEffect, useMemo, useRef, useState } from "react";
import { Bookmark, List, Trash2 } from "lucide-react";
import type { TocItem } from "../lib/reader-engine";
import type { BookmarkItem } from "../lib/storage/bookmarks";
import "./Sidebar.css";

interface SidebarProps {
  toc: TocItem[];
  bookmarks: BookmarkItem[];
  onNavigate: (target: string) => void;
  onRemoveBookmark: (bookmarkId: string) => void;
  currentHref?: string;
}

type SidebarTab = "toc" | "bookmarks";

function normalizeHref(href: string): string {
  const cleaned = href.trim().replace(/^\.\//, "").replace(/^\/+/, "");
  try {
    return decodeURIComponent(cleaned);
  } catch {
    return cleaned;
  }
}

function stripFragment(href: string): string {
  const idx = href.indexOf("#");
  return idx >= 0 ? href.slice(0, idx) : href;
}

export function findMatchingTocItem(toc: TocItem[], currentHref?: string): TocItem | null {
  if (!currentHref) return null;
  const targetFull = normalizeHref(currentHref);
  const targetBase = stripFragment(targetFull);

  const flat: TocItem[] = [];
  const collect = (items: TocItem[]) => {
    for (const item of items) {
      flat.push(item);
      if (item.subitems?.length) collect(item.subitems);
    }
  };
  collect(toc);

  for (const item of flat) {
    if (normalizeHref(item.href) === targetFull) return item;
  }
  for (const item of flat) {
    const itemBase = stripFragment(normalizeHref(item.href));
    if (
      itemBase === targetBase ||
      itemBase.endsWith(`/${targetBase}`) ||
      targetBase.endsWith(`/${itemBase}`)
    ) {
      return item;
    }
  }
  return null;
}

function formatBookmarkTime(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(timestamp));
  } catch {
    return "";
  }
}

function TocNode({
  item,
  onNavigate,
  depth,
  activeHref,
  activeRef,
}: {
  item: TocItem;
  onNavigate: (href: string) => void;
  depth: number;
  activeHref: string | null;
  activeRef: React.RefObject<HTMLButtonElement | null>;
}) {
  const isCurrent = activeHref !== null && activeHref === item.href;

  return (
    <li>
      <button
        ref={isCurrent ? activeRef : undefined}
        type="button"
        className={`toc-item${isCurrent ? " is-active" : ""}`}
        style={{ paddingLeft: `${12 + depth * 16}px` }}
        onClick={() => onNavigate(item.href)}
        title={item.label}
        aria-current={isCurrent ? "location" : undefined}
      >
        {item.label}
      </button>
      {item.subitems && item.subitems.length > 0 && (
        <ul className="toc-list">
          {item.subitems.map((sub) => (
            <TocNode
              key={sub.id || sub.href}
              item={sub}
              onNavigate={onNavigate}
              depth={depth + 1}
              activeHref={activeHref}
              activeRef={activeRef}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

export const Sidebar: React.FC<SidebarProps> = ({
  toc,
  bookmarks,
  onNavigate,
  onRemoveBookmark,
  currentHref,
}) => {
  const [activeTab, setActiveTab] = useState<SidebarTab>("toc");
  const activeTocItem = useMemo(() => findMatchingTocItem(toc, currentHref), [toc, currentHref]);
  const activeHref = activeTocItem?.href ?? null;
  const activeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (activeTab === "toc" && activeHref && activeRef.current) {
      activeRef.current.scrollIntoView({ block: "nearest" });
    }
  }, [activeTab, activeHref]);

  return (
    <aside id="toc-sidebar" className="sidebar" aria-label="Điều hướng sách">
      <div className="sidebar-tabs" role="tablist" aria-label="Mục lục và Đánh dấu">
        <button
          type="button"
          role="tab"
          id="tab-toc"
          aria-selected={activeTab === "toc"}
          aria-controls="panel-toc"
          className={`sidebar-tab-btn${activeTab === "toc" ? " is-active" : ""}`}
          onClick={() => setActiveTab("toc")}
        >
          <List size={14} strokeWidth={1.75} aria-hidden={true} />
          <span>Mục lục</span>
        </button>
        <button
          type="button"
          role="tab"
          id="tab-bookmarks"
          aria-selected={activeTab === "bookmarks"}
          aria-controls="panel-bookmarks"
          className={`sidebar-tab-btn${activeTab === "bookmarks" ? " is-active" : ""}`}
          onClick={() => setActiveTab("bookmarks")}
        >
          <Bookmark size={14} strokeWidth={1.75} aria-hidden={true} />
          <span>Đánh dấu</span>
          {bookmarks.length > 0 && (
            <span className="sidebar-tab-badge">{bookmarks.length}</span>
          )}
        </button>
      </div>

      {activeTab === "toc" ? (
        <div
          id="panel-toc"
          role="tabpanel"
          aria-labelledby="tab-toc"
          className="sidebar-panel"
        >
          {toc.length === 0 ? (
            <p className="toc-empty">Không có mục lục.</p>
          ) : (
            <nav aria-label="Danh sách chương">
              <ul className="toc-list toc-root">
                {toc.map((item) => (
                  <TocNode
                    key={item.id || item.href}
                    item={item}
                    onNavigate={onNavigate}
                    depth={0}
                    activeHref={activeHref}
                    activeRef={activeRef}
                  />
                ))}
              </ul>
            </nav>
          )}
        </div>
      ) : (
        <div
          id="panel-bookmarks"
          role="tabpanel"
          aria-labelledby="tab-bookmarks"
          className="sidebar-panel"
        >
          {bookmarks.length === 0 ? (
            <p className="toc-empty">
              Chưa có đánh dấu nào. Nhấn biểu tượng đánh dấu trên thanh công cụ để lưu vị trí đang đọc.
            </p>
          ) : (
            <ul className="bookmark-list">
              {bookmarks.map((bm) => (
                <li key={bm.id} className="bookmark-row">
                  <button
                    type="button"
                    className="bookmark-jump-btn"
                    onClick={() => onNavigate(bm.cfi)}
                    title={`Đi tới "${bm.chapterLabel}"`}
                  >
                    <span className="bookmark-chapter">{bm.chapterLabel}</span>
                    <span className="bookmark-meta">
                      {bm.percentage !== undefined ? `${bm.percentage}%` : ""}
                      {bm.percentage !== undefined ? " · " : ""}
                      {formatBookmarkTime(bm.createdAt)}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="bookmark-delete-btn"
                    onClick={() => onRemoveBookmark(bm.id)}
                    title="Xóa đánh dấu"
                    aria-label={`Xóa đánh dấu ${bm.chapterLabel}`}
                  >
                    <Trash2 size={14} strokeWidth={1.75} aria-hidden={true} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </aside>
  );
};
