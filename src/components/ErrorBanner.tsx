import React from "react";
import { AlertTriangle, X } from "lucide-react";
import "./ErrorBanner.css";

interface ErrorBannerProps {
  message: string;
  onDismiss: () => void;
}

export const ErrorBanner: React.FC<ErrorBannerProps> = ({ message, onDismiss }) => {
  return (
    <div className="error-banner" role="alert">
      <div className="error-banner-content">
        <AlertTriangle size={16} strokeWidth={2} className="error-banner-icon" aria-hidden={true} />
        <span>{message}</span>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="error-close"
        aria-label="Đóng thông báo lỗi"
        title="Đóng"
      >
        <X size={16} strokeWidth={2} aria-hidden={true} />
      </button>
    </div>
  );
};
