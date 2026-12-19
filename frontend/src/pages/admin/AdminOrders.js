import React, { useCallback, useEffect, useState } from "react";
import { Eye, Search, X } from "lucide-react";
import { adminApi } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import {
  FALLBACK_BOOK_COVER,
  formatCurrency,
  formatDate,
  getErrorMessage,
  getOrderStatusMeta,
  resolveBookImage,
} from "../../utils/formatters";
import Pagination from "../../components/Pagination";
import { OrderStatusBadge } from "../../components/StatusBadge";
import { ErrorState, LoadingState } from "../../components/LoadingState";

function AdminOrders() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, totalItems: 0 });
  const [statusFilter, setStatusFilter] = useState("");
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [detailModal, setDetailModal] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await adminApi.listOrders({
        page,
        limit: 8,
        status: statusFilter || undefined,
        keyword: keyword.trim() || undefined,
      });
      setOrders(res.orders || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, totalItems: 0 });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, keyword]);

  useEffect(() => {
    load();
  }, [load]);

  const openDetail = async (maDonHang) => {
    try {
      const res = await adminApi.getOrderDetail(maDonHang);
      setDetailModal(res);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  const handleStatusChange = async (maDonHang, trangThaiMoi) => {
    const label = getOrderStatusMeta(trangThaiMoi).label;
    const extra = trangThaiMoi === "Da huy" ? " (Tồn kho sách sẽ được hoàn lại tự động)" : "";
    if (!window.confirm(`Chuyển đơn hàng #${maDonHang} sang trạng thái "${label}"?${extra}`)) {
      return;
    }

    setUpdatingId(maDonHang);
    try {
      await adminApi.updateOrderStatus(maDonHang, trangThaiMoi);
      showToast(`Đã cập nhật đơn #${maDonHang} → ${label}.`);
      load();
      if (detailModal?.order?.maDonHang === maDonHang) {
        const refreshed = await adminApi.getOrderDetail(maDonHang);
        setDetailModal(refreshed);
      }
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div>
      <div className="admin-table-card p-3 mb-3">
        <div className="row g-2 align-items-center">
          <div className="col-md-5">
            <div className="input-group input-group-sm">
              <span className="input-group-text bg-white"><Search size={14} /></span>
              <input
                type="search"
                className="form-control"
                placeholder="Tìm mã đơn, tên khách, người nhận, SĐT..."
                value={keyword}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>
          <div className="col-md-4">
            <select
              className="form-select form-select-sm"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Tất cả trạng thái</option>
              <option value="Cho xac nhan">Chờ xác nhận</option>
              <option value="Da xac nhan">Đã xác nhận</option>
              <option value="Dang giao">Đang giao hàng</option>
              <option value="Da giao">Đã giao</option>
              <option value="Da huy">Đã hủy</option>
            </select>
          </div>
          <div className="col-md-3 text-md-end small text-muted">
            Tổng: <strong>{pagination.totalItems}</strong> đơn hàng
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="admin-table-card">
          <div className="table-responsive">
            <table className="table align-middle mb-0 small">
              <thead className="table-light">
                <tr>
                  <th className="ps-3">Mã đơn</th>
                  <th>Người đặt / Nhận</th>
                  <th>Ngày đặt</th>
                  <th className="text-end">Tổng tiền</th>
                  <th className="text-center">Trạng thái</th>
                  <th className="pe-3 text-end">Cập nhật</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="text-center py-4 text-muted">
                      Không có đơn hàng nào.
                    </td>
                  </tr>
                ) : (
                  orders.map((o) => {
                    const meta = getOrderStatusMeta(o.trangThai);
                    return (
                      <tr key={o.maDonHang}>
                        <td className="ps-3 fw-bold">#{o.maDonHang}</td>
                        <td>
                          <div className="fw-semibold">{o.hoTenNguoiNhan}</div>
                          <div className="text-muted" style={{ fontSize: "0.75rem" }}>
                            {o.soDienThoaiNhan} • TK: {o.hoTenKhachHang}
                          </div>
                        </td>
                        <td className="text-muted">{formatDate(o.ngayDat, true)}</td>
                        <td className="text-end fw-bold" style={{ color: "var(--xmas-red)" }}>
                          {formatCurrency(o.tongTien)}
                        </td>
                        <td className="text-center">
                          <OrderStatusBadge status={o.trangThai} />
                        </td>
                        <td className="pe-3 text-end">
                          <div className="d-inline-flex gap-1 align-items-center flex-wrap justify-content-end">
                            <button
                              className="btn btn-sm btn-outline-secondary p-1 px-2"
                              onClick={() => openDetail(o.maDonHang)}
                              title="Xem chi tiết"
                            >
                              <Eye size={14} />
                            </button>
                            {meta.nextAllowed.map((nextStatus) => (
                              <button
                                key={nextStatus}
                                disabled={updatingId === o.maDonHang}
                                onClick={() => handleStatusChange(o.maDonHang, nextStatus)}
                                className={`btn btn-sm py-1 px-2 ${
                                  nextStatus === "Da huy"
                                    ? "btn-outline-danger"
                                    : "btn-xmas-green"
                                }`}
                                style={{ fontSize: "0.74rem" }}
                              >
                                {getOrderStatusMeta(nextStatus).label}
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <div className="p-3 border-top">
            <Pagination
              currentPage={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={setPage}
            />
          </div>
        </div>
      )}

      {detailModal && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true">
          <div className="admin-modal p-4">
            <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
              <div>
                <h5 className="font-display fw-bold mb-0">
                  Chi tiết đơn hàng #{detailModal.order.maDonHang}
                </h5>
                <div className="small text-muted">
                  Đặt lúc {formatDate(detailModal.order.ngayDat, true)}
                </div>
              </div>
              <button className="btn btn-sm border-0" onClick={() => setDetailModal(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="row g-3 small mb-3">
              <div className="col-md-6">
                <div className="p-3 rounded-3 bg-light h-100">
                  <div className="text-muted mb-1">Khách hàng</div>
                  <div className="fw-bold">{detailModal.order.hoTenKhachHang}</div>
                  <div>{detailModal.order.emailKhachHang}</div>
                </div>
              </div>
              <div className="col-md-6">
                <div className="p-3 rounded-3 bg-light h-100">
                  <div className="text-muted mb-1">Người nhận & Giao hàng</div>
                  <div className="fw-bold">
                    {detailModal.order.hoTenNguoiNhan} ({detailModal.order.soDienThoaiNhan})
                  </div>
                  <div>{detailModal.order.diaChiNhan}</div>
                </div>
              </div>
              {detailModal.order.ghiChu && (
                <div className="col-12">
                  <div className="p-2 px-3 rounded-3" style={{ background: "var(--xmas-gold-soft)" }}>
                    <strong>Ghi chú:</strong> {detailModal.order.ghiChu}
                  </div>
                </div>
              )}
            </div>

            <div className="table-responsive mb-3">
              <table className="table align-middle small mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Sách</th>
                    <th className="text-end">Đơn giá</th>
                    <th className="text-center">SL</th>
                    <th className="text-end">Thành tiền</th>
                  </tr>
                </thead>
                <tbody>
                  {detailModal.items.map((item) => (
                    <tr key={item.maSach}>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <img
                            src={resolveBookImage(item.hinhAnh)}
                            alt={item.tenSach}
                            style={{ width: 32, height: 42, objectFit: "cover", borderRadius: 4 }}
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = FALLBACK_BOOK_COVER;
                            }}
                          />
                          <span className="fw-semibold">{item.tenSach}</span>
                        </div>
                      </td>
                      <td className="text-end">{formatCurrency(item.donGia)}</td>
                      <td className="text-center">{item.soLuong}</td>
                      <td className="text-end fw-bold">{formatCurrency(item.thanhTien)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="d-flex flex-wrap justify-content-between align-items-center pt-3 border-top gap-2">
              <div className="d-flex align-items-center gap-2">
                <OrderStatusBadge status={detailModal.order.trangThai} />
                {getOrderStatusMeta(detailModal.order.trangThai).nextAllowed.map((st) => (
                  <button
                    key={st}
                    className={`btn btn-sm rounded-pill px-3 ${
                      st === "Da huy" ? "btn-outline-danger" : "btn-xmas-green"
                    }`}
                    onClick={() => handleStatusChange(detailModal.order.maDonHang, st)}
                  >
                    Chuyển: {getOrderStatusMeta(st).label}
                  </button>
                ))}
              </div>
              <div className="fw-bold fs-5" style={{ color: "var(--xmas-red)" }}>
                Tổng: {formatCurrency(detailModal.order.tongTien)}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminOrders;
