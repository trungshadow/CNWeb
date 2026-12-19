import React from "react";
import { AlertCircle, BookOpen } from "lucide-react";

export function LoadingState({ message = "Đang tải dữ liệu..." }) {
  return (
    <div className="text-center py-5">
      <div className="spinner-border" style={{ color: "var(--xmas-red)" }} role="status">
        <span className="visually-hidden">Đang tải...</span>
      </div>
      <p className="mt-3 text-muted small fw-medium">{message}</p>
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="xmas-card p-4 p-md-5 text-center border-danger-subtle">
      <AlertCircle size={38} style={{ color: "var(--xmas-red)" }} className="mb-3" />
      <h5 className="fw-bold mb-2">Không thể tải dữ liệu</h5>
      <p className="text-muted mb-3">{message || "Vui lòng kiểm tra kết nối Backend và SQL Server."}</p>
      {onRetry && (
        <button className="btn btn-xmas-primary btn-sm px-4" onClick={onRetry}>
          Thử lại
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="xmas-card p-5 text-center">
      <BookOpen size={42} style={{ color: "var(--xmas-gold)" }} className="mb-3" />
      <h4 className="fw-bold mb-2">{title}</h4>
      {description && <p className="text-muted mb-4">{description}</p>}
      {action}
    </div>
  );
}
