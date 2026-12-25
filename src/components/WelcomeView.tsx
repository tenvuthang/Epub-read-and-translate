import React from "react";
import { BookOpen, FolderOpen } from "lucide-react";
import "./WelcomeView.css";

interface WelcomeViewProps {
  mode: "idle" | "loading";
  onOpenEpub: () => void;
}

export const WelcomeView: React.FC<WelcomeViewProps> = ({ mode, onOpenEpub }) => {
  if (mode === "loading") {
    return (
      <div className="welcome" role="status" aria-live="polite">
        <div className="loading-spinner" aria-hidden={true} />
        <p className="welcome-sub">Đang tải sách...</p>
      </div>
    );
  }

  return (
    <div className="welcome">
      <div className="welcome-icon-wrap" aria-hidden={true}>
        <BookOpen size={44} strokeWidth={1.5} />
      </div>
      <h1 className="welcome-title">EPUB Reader</h1>
      <p className="welcome-sub">Nhấn &ldquo;Mở EPUB&rdquo; để bắt đầu đọc sách.</p>
      <button type="button" className="btn-open large" onClick={onOpenEpub}>
        <FolderOpen size={17} strokeWidth={1.75} aria-hidden={true} />
        <span>Mở EPUB</span>
      </button>
    </div>
  );
};
