import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import "./ReadingFooter.css";

interface ReadingFooterProps {
  percentage?: number;
  onPrevChapter: () => void;
  onNextChapter: () => void;
}

export const ReadingFooter: React.FC<ReadingFooterProps> = ({
  percentage,
  onPrevChapter,
  onNextChapter,
}) => {
  const safePercent =
    typeof percentage === "number" && Number.isFinite(percentage)
      ? Math.min(100, Math.max(0, percentage))
      : undefined;

  const displayPercent =
    safePercent !== undefined ? `${Math.round(safePercent)}%` : "—";

  return (
    <footer className="reading-footer" aria-label="Điều khiển đọc sách">
      <button
        type="button"
        className="footer-nav-btn"
        onClick={onPrevChapter}
        title="Chương trước"
        aria-label="Chuyển tới chương trước"
      >
        <ChevronLeft size={16} strokeWidth={1.75} aria-hidden={true} />
        <span>Chương trước</span>
      </button>

      <div className="footer-progress">
        <div
          className="footer-progress-track"
          role="progressbar"
          aria-label="Tiến độ đọc"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={safePercent !== undefined ? Math.round(safePercent) : 0}
        >
          <div
            className="footer-progress-fill"
            style={{ width: `${safePercent ?? 0}%` }}
          />
        </div>
        <span className="footer-progress-label" aria-live="polite">
          {displayPercent}
        </span>
      </div>

      <button
        type="button"
        className="footer-nav-btn"
        onClick={onNextChapter}
        title="Chương sau"
        aria-label="Chuyển tới chương sau"
      >
        <span>Chương sau</span>
        <ChevronRight size={16} strokeWidth={1.75} aria-hidden={true} />
      </button>
    </footer>
  );
};
