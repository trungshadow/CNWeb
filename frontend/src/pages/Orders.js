import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Eye, Package, XCircle } from "lucide-react";
import { orderApi } from "../services/api";
import { useToast } from "../context/ToastContext";
import { formatCurrency, formatDate, getErrorMessage } from "../utils/formatters";
import { OrderStatusBadge } from "../components/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "../components/LoadingState";

function Orders() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelingId, setCancelingId] = useState(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await orderApi.getMyOrders();
      setOrders(res.orders || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleCancel = async (maDonHang) => {
    if (!window.confirm(`Bạn có chắc muốn hủy đơn hàng #${maDonHang}? Số lượng sách sẽ được hoàn lại kho.`)) {
      return;
    }
    setCancelingId(maDonHang);
    try {
      const res = await orderApi.cancelOrder(maDonHang);
      showToast(res.message || "Đã hủy đơn hàng.");
      loadOrders();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setCancelingId(null);
    }
  };

  return (
    <div>
      <section className="xmas-page-banner">
        <div className="container">
          <div className="d-flex align-items-center gap-2 small text-uppercase fw-bold mb-1" style={{ color: "var(--xmas-gold-light)", letterSpacing: "0.1em" }}>
            <Package size={14} />
            Christmas BookStore 2026
          </div>
          <h1 className="font-display fw-bold mb-1">Đơn Hàng Của Tôi</h1>
          <p className="mb-0 opacity-85">
            Theo dõi trạng thái giao hàng và xem chi tiết từng đơn sách đã đặt.
          </p>
        </div>
      </section>

      <div className="container pb-5">
        {loading ? (
          <LoadingState message="Đang tải lịch sử đơn hàng..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadOrders} />
        ) : orders.length === 0 ? (
          <EmptyState
            title="Bạn chưa có đơn hàng nào"
            description="Hãy khám phá những tựa sách tuyệt vời cho mùa Giáng sinh 2026!"
            action={
              <Link to="/books" className="btn btn-xmas-primary rounded-pill px-4">
                Mua sắm ngay
              </Link>
            }
          />
        ) : (
          <div className="xmas-card overflow-hidden">
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead style={{ background: "var(--xmas-cream)" }}>
                  <tr className="small text-uppercase text-muted">
                    <th className="ps-4 py-3">Mã đơn</th>
                    <th className="py-3">Ngày đặt</th>
                    <th className="py-3">Người nhận</th>
                    <th className="py-3 text-end">Tổng tiền</th>
                    <th className="py-3 text-center">Trạng thái</th>
                    <th className="pe-4 py-3 text-end">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order.maDonHang}>
                      <td className="ps-4 fw-bold">#{order.maDonHang}</td>
                      <td className="small text-muted">{formatDate(order.ngayDat, true)}</td>
                      <td>
                        <div className="fw-medium small">{order.hoTenNguoiNhan}</div>
                        <div className="text-muted" style={{ fontSize: "0.76rem" }}>
                          {order.soDienThoaiNhan}
                        </div>
                      </td>
                      <td className="text-end fw-bold" style={{ color: "var(--xmas-red)" }}>
                        {formatCurrency(order.tongTien)}
                      </td>
                      <td className="text-center">
                        <OrderStatusBadge status={order.trangThai} />
                      </td>
                      <td className="pe-4 text-end">
                        <div className="d-inline-flex gap-2">
                          <Link
                            to={`/orders/${order.maDonHang}`}
                            className="btn btn-sm btn-xmas-outline rounded-pill px-3 d-inline-flex align-items-center gap-1"
                          >
                            <Eye size={14} />
                            <span>Chi tiết</span>
                          </Link>
                          {order.trangThai === "Cho xac nhan" && (
                            <button
                              className="btn btn-sm btn-outline-danger rounded-pill px-3 d-inline-flex align-items-center gap-1"
                              disabled={cancelingId === order.maDonHang}
                              onClick={() => handleCancel(order.maDonHang)}
                            >
                              <XCircle size={14} />
                              <span>{cancelingId === order.maDonHang ? "Đang hủy..." : "Hủy"}</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Orders;
