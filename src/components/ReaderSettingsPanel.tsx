import React, { useEffect, useRef } from "react";
import { Minus, Plus, RotateCcw, X } from "lucide-react";
import type {
  ReadingContentWidth,
  ReadingFontFamily,
  ReadingSettings,
  ReadingThemeId,
} from "../lib/reader-engine";
import "./ReaderSettingsPanel.css";

interface ReaderSettingsPanelProps {
  settings: ReadingSettings;
  onChange: (next: ReadingSettings) => void;
  onReset: () => void;
  onClose: () => void;
}

const READING_THEMES: ReadonlyArray<{ id: ReadingThemeId; label: string; swatchBg: string; swatchFg: string }> = [
  { id: "paper", label: "Paper", swatchBg: "#ffffff", swatchFg: "#1c1917" },
  { id: "sepia", label: "Sepia", swatchBg: "#fbf7ee", swatchFg: "#292524" },
  { id: "dark", label: "Dark", swatchBg: "#1a1b1e", swatchFg: "#d6d3d1" },
];

const FONT_OPTIONS: ReadonlyArray<{ id: ReadingFontFamily; label: string }> = [
  { id: "original", label: "Mặc định" },
  { id: "serif", label: "Serif" },
  { id: "sans", label: "Sans" },
  { id: "mono", label: "Mono" },
];

const WIDTH_OPTIONS: ReadonlyArray<{ id: ReadingContentWidth; label: string }> = [
  { id: "narrow", label: "Hẹp" },
  { id: "medium", label: "Vừa" },
  { id: "wide", label: "Rộng" },
  { id: "full", label: "Đầy" },
];

export const ReaderSettingsPanel: React.FC<ReaderSettingsPanelProps> = ({
  settings,
  onChange,
  onReset,
  onClose,
}) => {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (panelRef.current && target && !panelRef.current.contains(target)) {
        const trigger = (target as HTMLElement)?.closest?.("[data-settings-trigger]");
        if (!trigger) onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [onClose]);

  const update = (patch: Partial<ReadingSettings>) => {
    onChange({ ...settings, ...patch });
  };

  return (
    <div
      ref={panelRef}
      id="reader-settings-panel"
      className="reader-settings-panel"
      role="dialog"
      aria-label="Cài đặt đọc sách"
    >
      <div className="settings-header">
        <span className="settings-title">Cài đặt đọc</span>
        <div className="settings-header-actions">
          <button
            type="button"
            className="settings-icon-btn"
            onClick={onReset}
            title="Đặt lại mặc định"
            aria-label="Đặt lại cài đặt đọc mặc định"
          >
            <RotateCcw size={14} strokeWidth={1.75} aria-hidden={true} />
          </button>
          <button
            type="button"
            className="settings-icon-btn"
            onClick={onClose}
            title="Đóng"
            aria-label="Đóng bảng cài đặt đọc"
          >
            <X size={15} strokeWidth={1.75} aria-hidden={true} />
          </button>
        </div>
      </div>

      {/* Reading Theme */}
      <div className="settings-group">
        <span className="settings-label">Nền đọc (Reading Theme)</span>
        <div className="settings-theme-grid" role="radiogroup" aria-label="Nền đọc">
          {READING_THEMES.map((t) => {
            const active = settings.theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={active}
                className={`settings-theme-btn${active ? " is-active" : ""}`}
                onClick={() => update({ theme: t.id })}
              >
                <span
                  className="settings-theme-swatch"
                  style={{ background: t.swatchBg, color: t.swatchFg }}
                  aria-hidden={true}
                >
                  Aa
                </span>
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Font Size */}
      <div className="settings-group">
        <div className="settings-label-row">
          <label htmlFor="setting-font-size" className="settings-label">
            Cỡ chữ
          </label>
          <span className="settings-value">{settings.fontSize}px</span>
        </div>
        <div className="settings-stepper-row">
          <button
            type="button"
            className="settings-step-btn"
            onClick={() => update({ fontSize: Math.max(14, settings.fontSize - 1) })}
            disabled={settings.fontSize <= 14}
            aria-label="Giảm cỡ chữ"
            title="Giảm cỡ chữ"
          >
            <Minus size={14} strokeWidth={2} aria-hidden={true} />
          </button>
          <input
            id="setting-font-size"
            type="range"
            min={14}
            max={28}
            step={1}
            value={settings.fontSize}
            onChange={(e) => update({ fontSize: Number(e.target.value) })}
            className="settings-range"
          />
          <button
            type="button"
            className="settings-step-btn"
            onClick={() => update({ fontSize: Math.min(28, settings.fontSize + 1) })}
            disabled={settings.fontSize >= 28}
            aria-label="Tăng cỡ chữ"
            title="Tăng cỡ chữ"
          >
            <Plus size={14} strokeWidth={2} aria-hidden={true} />
          </button>
        </div>
      </div>

      {/* Font Family */}
      <div className="settings-group">
        <span className="settings-label">Font chữ</span>
        <div className="settings-segment" role="radiogroup" aria-label="Font chữ">
          {FONT_OPTIONS.map((f) => {
            const active = settings.fontFamily === f.id;
            return (
              <button
                key={f.id}
                type="button"
                role="radio"
                aria-checked={active}
                className={`settings-segment-btn${active ? " is-active" : ""}`}
                onClick={() => update({ fontFamily: f.id })}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Line Height */}
      <div className="settings-group">
        <div className="settings-label-row">
          <label htmlFor="setting-line-height" className="settings-label">
            Giãn dòng
          </label>
          <span className="settings-value">{settings.lineHeight.toFixed(2)}</span>
        </div>
        <div className="settings-stepper-row">
          <button
            type="button"
            className="settings-step-btn"
            onClick={() =>
              update({
                lineHeight: Math.max(1.3, Math.round((settings.lineHeight - 0.1) * 100) / 100),
              })
            }
            disabled={settings.lineHeight <= 1.3}
            aria-label="Giảm giãn dòng"
            title="Giảm giãn dòng"
          >
            <Minus size={14} strokeWidth={2} aria-hidden={true} />
          </button>
          <input
            id="setting-line-height"
            type="range"
            min={1.3}
            max={2.2}
            step={0.05}
            value={settings.lineHeight}
            onChange={(e) => update({ lineHeight: Number(e.target.value) })}
            className="settings-range"
          />
          <button
            type="button"
            className="settings-step-btn"
            onClick={() =>
              update({
                lineHeight: Math.min(2.2, Math.round((settings.lineHeight + 0.1) * 100) / 100),
              })
            }
            disabled={settings.lineHeight >= 2.2}
            aria-label="Tăng giãn dòng"
            title="Tăng giãn dòng"
          >
            <Plus size={14} strokeWidth={2} aria-hidden={true} />
          </button>
        </div>
      </div>

      {/* Content Width / Margins */}
      <div className="settings-group">
        <span className="settings-label">Lề & độ rộng dòng</span>
        <div className="settings-segment" role="radiogroup" aria-label="Độ rộng dòng đọc">
          {WIDTH_OPTIONS.map((w) => {
            const active = settings.contentWidth === w.id;
            return (
              <button
                key={w.id}
                type="button"
                role="radio"
                aria-checked={active}
                className={`settings-segment-btn${active ? " is-active" : ""}`}
                onClick={() => update({ contentWidth: w.id })}
              >
                {w.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
