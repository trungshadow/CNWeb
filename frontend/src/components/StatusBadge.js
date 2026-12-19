import React from "react";
import { getOrderStatusMeta } from "../utils/formatters";

export function OrderStatusBadge({ status }) {
  const meta = getOrderStatusMeta(status);
  return (
    <span className={`badge rounded-pill px-3 py-2 fw-semibold ${meta.badgeClass}`}>
      {meta.label}
    </span>
  );
}

export function StockBadge({ quantity }) {
  const qty = Number(quantity || 0);
  if (qty <= 0) {
    return <span className="badge rounded-pill bg-danger-subtle text-danger border border-danger-subtle">Hết hàng</span>;
  }
  if (qty <= 10) {
    return <span className="badge rounded-pill bg-warning-subtle text-warning-emphasis border border-warning-subtle">Sắp hết ({qty})</span>;
  }
  return <span className="badge rounded-pill bg-success-subtle text-success border border-success-subtle">Còn hàng ({qty})</span>;
}
