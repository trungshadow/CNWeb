import React, { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  Package,
  Phone,
  Truck,
  User,
  XCircle,
} from "lucide-react";
import { orderApi } from "../services/api";
import { useToast } from "../context/ToastContext";
import {
  FALLBACK_BOOK_COVER,
  formatCurrency,
  formatDate,
  getErrorMessage,
  getOrderStatusMeta,
  resolveBookImage,
} from "../utils/formatters";
import { OrderStatusBadge } from "../components/StatusBadge";
import { ErrorState, LoadingState } from "../components/LoadingState";

const STEPS = [
  { key: "Cho xac nhan", label: "Chờ xác nhận", icon: Package },
  { key: "Da xac nhan", label: "Đã xác nhận", icon: CheckCircle2 },
  { key: "Dang giao", label: "Đang giao", icon: Truck },
  { key: "Da giao", label: "Đã giao", icon: CheckCircle2 },
];

function OrderDetail() {
  const { id } = useParams();
  const location = useLocation();
  const { showToast } = useToast();

  const [order, setOrder] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [canceling, setCanceling] = useState(false);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await orderApi.getOrderDetail(id);
      setOrder(res.order);
      setItems(res.items || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleCancel = async () => {
    if (!window.confirm("Bạn có chắc muốn hủy đơn hàng này? Tồn kho sẽ được hoàn lại tự động.")) return;
    setCanceling(true);
    try {
      const res = await orderApi.cancelOrder(id);
      showToast(res.message || "Đã hủy đơn hàng.");
      loadDetail();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setCanceling(false);
    }
  };

  if (loading) return <LoadingState message="Đang tải chi tiết đơn hàng..." />;
  if (error || !order) {
    return (
      <div className="container py-5">
        <ErrorState message={error} onRetry={loadDetail} />
        <div className="text-center mt-3">
          <Link to="/orders" className="btn btn-xmas-outline rounded-pill px-4">
            <ArrowLeft size={16} className="me-1" />
            Quay lại danh sách đơn hàng
          </Link>
        </div>
      </div>
    );
  }

  const meta = getOrderStatusMeta(order.trangThai);

  return (
    <div className="container py-4 py-md-5">
      {location.state?.justPlaced && (
        <div className="alert alert-success d-flex align-items-center gap-3 rounded-4 mb-4 p-4 border-success-subtle shadow-sm">
          <CheckCircle2 size={34} className="text-success flex-shrink-0" />
          <div>
            <h5 className="fw-bold mb-1">Cảm ơn bạn đã đặt hàng tại Christmas BookStore 2026!</h5>
            <p className="mb-0 small">
              Đơn hàng <strong>#{order.maDonHang}</strong> đã được ghi nhận thành công và đang chờ xác nhận.
            </p>
          </div>
        </div>
      )}

      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <Link to="/orders" className="small text-muted d-inline-flex align-items-center gap-1 mb-1">
            <ArrowLeft size={14} /> Quay lại đơn hàng của tôi
          </Link>
          <h1 className="font-display fw-bold mb-0" style={{ color: "var(--xmas-green-dark)" }}>
            Đơn Hàng #{order.maDonHang}
          </h1>
          <div className="small text-muted">Đặt lúc {formatDate(order.ngayDat, true)}</div>
        </div>
        <div className="d-flex align-items-center gap-3">
          <OrderStatusBadge status={order.trangThai} />
          {order.trangThai === "Cho xac nhan" && (
            <button
              className="btn btn-outline-danger rounded-pill px-3 btn-sm d-inline-flex align-items-center gap-1"
              onClick={handleCancel}
              disabled={canceling}
            >
              <XCircle size={15} />
              <span>{canceling ? "Đang hủy..." : "Hủy đơn hàng"}</span>
            </button>
          )}
        </div>
      </div>

      {/* STATUS TIMELINE */}
      {order.trangThai !== "Da huy" ? (
        <div className="xmas-card p-4 mb-4">
          <div className="xmas-timeline">
            {STEPS.map((step, idx) => {
              const Icon = step.icon;
              const cls =
                idx < meta.step
                  ? "done"
                  : idx === meta.step
                  ? "current"
                  : "";
              return (
                <div key={step.key} className={`xmas-timeline-step ${cls}`}>
                  <div className="xmas-timeline-dot">
                    <Icon size={16} />
                  </div>
                  <div className="small fw-semibold">{step.label}</div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="alert alert-danger rounded-4 d-flex align-items-center gap-2 mb-4">
          <XCircle size={18} />
          <span>Đơn hàng này đã bị hủy. Số lượng sách đã được hoàn lại vào kho.</span>
        </div>
      )}

      <div className="row g-4">
        <div className="col-lg-8">
          <div className="xmas-card overflow-hidden">
            <div className="p-3 border-bottom fw-bold" style={{ background: "var(--xmas-cream)" }}>
              Sản phẩm trong đơn ({items.length})
            </div>
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead>
                  <tr className="small text-muted">
                    <th className="ps-4">Sách</th>
                    <th className="text-end">Đơn giá</th>
                    <th className="text-center">SL</th>
                    <th className="pe-4 text-end">Thành tiền</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.maSach}>
                      <td className="ps-4 py-3">
                        <div className="d-flex align-items-center gap-3">
                          <img
                            src={resolveBookImage(item.hinhAnh)}
                            alt={item.tenSach}
                            style={{ width: 46, height: 64, objectFit: "cover", borderRadius: 6 }}
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = FALLBACK_BOOK_COVER;
                            }}
                          />
                          <div>
                            <Link to={`/books/${item.maSach}`} className="fw-bold text-dark">
                              {item.tenSach}
                            </Link>
                            <div className="small text-muted">{item.tacGia}</div>
                          </div>
                        </div>
                      </td>
                      <td className="text-end">{formatCurrency(item.donGia)}</td>
                      <td className="text-center fw-semibold">{item.soLuong}</td>
                      <td className="pe-4 text-end fw-bold" style={{ color: "var(--xmas-red)" }}>
                        {formatCurrency(item.thanhTien)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="p-4 border-top d-flex justify-content-between align-items-center">
              <span className="fw-bold">Tổng tiền đơn hàng</span>
              <span className="fw-bold fs-4" style={{ color: "var(--xmas-red)" }}>
                {formatCurrency(order.tongTien)}
              </span>
            </div>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="xmas-card p-4">
            <h5 className="font-display fw-bold mb-3" style={{ color: "var(--xmas-green-dark)" }}>
              Thông Tin Giao Nhận
            </h5>
            <div className="d-flex flex-column gap-3 small">
              <div className="d-flex gap-2">
                <User size={16} style={{ color: "var(--xmas-gold)" }} className="mt-1 flex-shrink-0" />
                <div>
                  <div className="text-muted">Người nhận</div>
                  <div className="fw-semibold">{order.hoTenNguoiNhan}</div>
                </div>
              </div>
              <div className="d-flex gap-2">
                <Phone size={16} style={{ color: "var(--xmas-gold)" }} className="mt-1 flex-shrink-0" />
                <div>
                  <div className="text-muted">Số điện thoại</div>
                  <div className="fw-semibold">{order.soDienThoaiNhan}</div>
                </div>
              </div>
              <div className="d-flex gap-2">
                <MapPin size={16} style={{ color: "var(--xmas-gold)" }} className="mt-1 flex-shrink-0" />
                <div>
                  <div className="text-muted">Địa chỉ giao hàng</div>
                  <div className="fw-semibold">{order.diaChiNhan}</div>
                </div>
              </div>
              {order.ghiChu && (
                <div className="p-3 rounded-3" style={{ background: "var(--xmas-cream)" }}>
                  <div className="text-muted mb-1">Ghi chú</div>
                  <div>{order.ghiChu}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default OrderDetail;
