import React, { createContext, useCallback, useContext, useState } from "react";
import { CheckCircle2, AlertCircle, AlertTriangle, X } from "lucide-react";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = "success", duration = 3500) => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => removeToast(id), duration);
      }
    },
    [removeToast]
  );

  const iconFor = (type) => {
    if (type === "error") return <AlertCircle size={18} className="text-danger flex-shrink-0 mt-1" />;
    if (type === "warning") return <AlertTriangle size={18} className="text-warning flex-shrink-0 mt-1" />;
    return <CheckCircle2 size={18} className="text-success flex-shrink-0 mt-1" />;
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="xmas-toast-stack" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className={`xmas-toast ${toast.type}`} role="status">
            {iconFor(toast.type)}
            <div className="small fw-medium flex-grow-1">{toast.message}</div>
            <button
              type="button"
              className="btn btn-sm p-0 border-0 text-muted"
              onClick={() => removeToast(toast.id)}
              aria-label="Đóng thông báo"
            >
              <X size={15} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast phải được dùng bên trong ToastProvider");
  return ctx;
}
