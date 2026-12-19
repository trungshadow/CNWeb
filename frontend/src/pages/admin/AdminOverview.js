import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  DollarSign,
  Package,
  TrendingUp,
  Users,
} from "lucide-react";
import { adminApi } from "../../services/api";
import {
  FALLBACK_BOOK_COVER,
  formatCurrency,
  formatDate,
  getErrorMessage,
  getOrderStatusMeta,
  resolveBookImage,
} from "../../utils/formatters";
import { OrderStatusBadge } from "../../components/StatusBadge";
import { ErrorState, LoadingState } from "../../components/LoadingState";

function AdminOverview({ onNavigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await adminApi.getStats();
      setData(res);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingState message="Đang tổng hợp số liệu thống kê..." />;
  if (error || !data) return <ErrorState message={error} onRetry={load} />;

  const { summary, ordersByStatus, monthlyRevenue, recentOrders, lowStockBooks, topSellingBooks } = data;
  const maxRevenue = Math.max(1, ...monthlyRevenue.map((m) => m.doanhThu));
  const totalStatusCount = Math.max(1, ordersByStatus.reduce((s, r) => s + r.soLuong, 0));

  const kpis = [
    {
      label: "Tổng doanh thu",
      value: formatCurrency(summary.totalRevenue),
      sub: `Đã giao: ${formatCurrency(summary.completedRevenue)}`,
      icon: DollarSign,
      bg: "#f9ecec",
      color: "var(--xmas-red)",
    },
    {
      label: "Tổng đơn hàng",
      value: summary.totalOrders,
      sub: `${summary.pendingOrders} đơn chờ xác nhận`,
      icon: Package,
      bg: "#e9f3ef",
      color: "var(--xmas-green)",
    },
    {
      label: "Khách hàng",
      value: summary.totalCustomers,
      sub: `${summary.totalCategories} danh mục hoạt động`,
      icon: Users,
      bg: "#fbf4e2",
      color: "#9a741b",
    },
    {
      label: "Sách đang bán",
      value: summary.totalActiveBooks,
      sub: `${summary.lowStockCount} sách sắp hết hàng`,
      icon: BookOpen,
      bg: "#eef2ff",
      color: "#364fc7",
    },
  ];

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-3">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div className="col-sm-6 col-xl-3" key={kpi.label}>
              <div className="admin-kpi-card d-flex align-items-center justify-content-between gap-3">
                <div>
                  <div className="small text-muted fw-semibold mb-1">{kpi.label}</div>
                  <div className="fs-4 fw-bold text-dark">{kpi.value}</div>
                  <div className="text-muted mt-1" style={{ fontSize: "0.76rem" }}>
                    {kpi.sub}
                  </div>
                </div>
                <div
                  className="admin-kpi-icon"
                  style={{ background: kpi.bg, color: kpi.color }}
                >
                  <Icon size={22} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* CHARTS */}
      <div className="row g-4">
        <div className="col-lg-7">
          <div className="admin-table-card p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-4">
              <h6 className="fw-bold mb-0 d-flex align-items-center gap-2">
                <TrendingUp size={18} style={{ color: "var(--xmas-green)" }} />
                Doanh thu 6 tháng gần nhất
              </h6>
              <span className="small text-muted">Không tính đơn đã hủy</span>
            </div>

            {monthlyRevenue.length === 0 ? (
              <div className="text-center py-5 text-muted small">
                Chưa có dữ liệu đơn hàng để vẽ biểu đồ doanh thu.
              </div>
            ) : (
              <div
                className="d-flex align-items-end justify-content-around gap-2 pt-3"
                style={{ height: 220 }}
              >
                {monthlyRevenue.map((m) => {
                  const pct = Math.max(8, Math.round((m.doanhThu / maxRevenue) * 100));
                  return (
                    <div
                      key={m.thang}
                      className="d-flex flex-column align-items-center flex-grow-1"
                      style={{ height: "100%" }}
                    >
                      <div className="small text-muted mb-1" style={{ fontSize: "0.72rem" }}>
                        {m.doanhThu > 0 ? `${Math.round(m.doanhThu / 1000)}k` : "0"}
                      </div>
                      <div className="w-100 d-flex align-items-end justify-content-center flex-grow-1">
                        <div
                          className="admin-chart-bar"
                          style={{ width: "58%", maxWidth: 52, height: `${pct}%` }}
                          title={`${m.thang}: ${formatCurrency(m.doanhThu)} (${m.soDon} đơn)`}
                        />
                      </div>
                      <div className="small fw-semibold mt-2">{m.thang}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-5">
          <div className="admin-table-card p-4 h-100">
            <h6 className="fw-bold mb-4">Phân bổ trạng thái đơn hàng</h6>
            {ordersByStatus.length === 0 ? (
              <div className="text-center py-5 text-muted small">
                Chưa có đơn hàng nào trong hệ thống.
              </div>
            ) : (
              <div className="d-flex flex-column gap-3">
                {ordersByStatus.map((row) => {
                  const meta = getOrderStatusMeta(row.trangThai);
                  const pct = Math.round((row.soLuong / totalStatusCount) * 100);
                  return (
                    <div key={row.trangThai}>
                      <div className="d-flex justify-content-between small mb-1">
                        <span className="fw-semibold">{meta.label}</span>
                        <span>
                          <strong>{row.soLuong}</strong> đơn ({pct}%)
                        </span>
                      </div>
                      <div className="progress" style={{ height: 10, borderRadius: 999 }}>
                        <div
                          className={`progress-bar ${meta.badgeClass.split(" ")[0]}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* RECENT ORDERS & LOW STOCK */}
      <div className="row g-4">
        <div className="col-lg-7">
          <div className="admin-table-card">
            <div className="p-3 border-bottom d-flex justify-content-between align-items-center">
              <h6 className="fw-bold mb-0">Đơn hàng gần đây</h6>
              <button
                className="btn btn-sm btn-link text-decoration-none p-0"
                onClick={() => onNavigate("orders")}
              >
                Xem tất cả →
              </button>
            </div>
            <div className="table-responsive">
              <table className="table align-middle mb-0 small">
                <thead className="table-light">
                  <tr>
                    <th className="ps-3">Mã</th>
                    <th>Khách hàng</th>
                    <th>Ngày đặt</th>
                    <th className="text-end">Tổng tiền</th>
                    <th className="pe-3 text-center">Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="text-center py-4 text-muted">
                        Chưa có đơn hàng nào.
                      </td>
                    </tr>
                  ) : (
                    recentOrders.map((o) => (
                      <tr key={o.maDonHang}>
                        <td className="ps-3 fw-bold">#{o.maDonHang}</td>
                        <td>{o.hoTenNguoiNhan}</td>
                        <td className="text-muted">{formatDate(o.ngayDat)}</td>
                        <td className="text-end fw-bold" style={{ color: "var(--xmas-red)" }}>
                          {formatCurrency(o.tongTien)}
                        </td>
                        <td className="pe-3 text-center">
                          <OrderStatusBadge status={o.trangThai} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="admin-table-card mb-4">
            <div className="p-3 border-bottom d-flex justify-content-between align-items-center">
              <h6 className="fw-bold mb-0 d-flex align-items-center gap-2">
                <AlertTriangle size={16} className="text-warning" />
                Cảnh báo tồn kho (≤ 15)
              </h6>
              <button
                className="btn btn-sm btn-link text-decoration-none p-0"
                onClick={() => onNavigate("inventory")}
              >
                Quản lý kho →
              </button>
            </div>
            <ul className="list-group list-group-flush small">
              {lowStockBooks.length === 0 ? (
                <li className="list-group-item text-center text-muted py-3">
                  Tất cả sách đều còn tồn kho dồi dào.
                </li>
              ) : (
                lowStockBooks.map((b) => (
                  <li
                    key={b.maSach}
                    className="list-group-item d-flex justify-content-between align-items-center"
                  >
                    <div className="text-truncate me-2">
                      <div className="fw-semibold text-truncate">{b.tenSach}</div>
                      <div className="text-muted" style={{ fontSize: "0.75rem" }}>
                        {b.tenDanhMuc}
                      </div>
                    </div>
                    <span
                      className={`badge rounded-pill ${
                        b.soLuongTon === 0 ? "bg-danger" : "bg-warning text-dark"
                      }`}
                    >
                      Còn {b.soLuongTon}
                    </span>
                  </li>
                ))
              )}
            </ul>
          </div>

          {topSellingBooks.length > 0 && (
            <div className="admin-table-card">
              <div className="p-3 border-bottom fw-bold small">Top sách bán chạy</div>
              <ul className="list-group list-group-flush small">
                {topSellingBooks.map((b) => (
                  <li
                    key={b.maSach}
                    className="list-group-item d-flex align-items-center gap-2"
                  >
                    <img
                      src={resolveBookImage(b.hinhAnh)}
                      alt={b.tenSach}
                      style={{ width: 32, height: 42, objectFit: "cover", borderRadius: 4 }}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = FALLBACK_BOOK_COVER;
                      }}
                    />
                    <div className="flex-grow-1 min-w-0">
                      <div className="fw-semibold text-truncate">{b.tenSach}</div>
                      <div className="text-muted" style={{ fontSize: "0.74rem" }}>
                        Đã bán {b.daBan} cuốn
                      </div>
                    </div>
                    <span className="fw-bold" style={{ color: "var(--xmas-red)" }}>
                      {formatCurrency(b.doanhThu)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminOverview;
