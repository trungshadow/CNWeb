import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CheckCircle2, Gift, MapPin, ShieldCheck } from "lucide-react";
import { orderApi } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import {
  FALLBACK_BOOK_COVER,
  formatCurrency,
  getErrorMessage,
  resolveBookImage,
} from "../utils/formatters";
import { EmptyState } from "../components/LoadingState";

function Checkout() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { cartItems, totalPrice, hasStockIssue, fetchCart } = useCart();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    hoTenNguoiNhan: "",
    soDienThoaiNhan: "",
    diaChiNhan: "",
    ghiChu: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        hoTenNguoiNhan: prev.hoTenNguoiNhan || user.hoTen || "",
        soDienThoaiNhan: prev.soDienThoaiNhan || user.soDienThoai || "",
        diaChiNhan: prev.diaChiNhan || user.diaChi || "",
      }));
    }
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.hoTenNguoiNhan.trim() || !form.soDienThoaiNhan.trim() || !form.diaChiNhan.trim()) {
      setError("Vui lòng điền đầy đủ họ tên, số điện thoại và địa chỉ người nhận.");
      return;
    }
    if (hasStockIssue) {
      setError("Giỏ hàng có sản phẩm vượt tồn kho. Vui lòng kiểm tra lại giỏ hàng.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const res = await orderApi.createOrder({
        hoTenNguoiNhan: form.hoTenNguoiNhan.trim(),
        soDienThoaiNhan: form.soDienThoaiNhan.trim(),
        diaChiNhan: form.diaChiNhan.trim(),
        ghiChu: form.ghiChu.trim() || undefined,
      });
      await fetchCart();
      showToast(`Đặt hàng thành công! Mã đơn hàng #${res.order.maDonHang}.`);
      navigate(`/orders/${res.order.maDonHang}`, { state: { justPlaced: true } });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (cartItems.length === 0) {
    return (
      <div className="container py-5">
        <EmptyState
          title="Chưa có sản phẩm để thanh toán"
          description="Hãy thêm sách vào giỏ hàng trước khi tiến hành đặt hàng."
          action={
            <Link to="/books" className="btn btn-xmas-primary rounded-pill px-4">
              Quay lại mua sắm
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div>
      <section className="xmas-page-banner">
        <div className="container">
          <div className="d-flex align-items-center gap-2 small text-uppercase fw-bold mb-1" style={{ color: "var(--xmas-gold-light)", letterSpacing: "0.1em" }}>
            <Gift size={14} />
            Hoàn tất đơn hàng
          </div>
          <h1 className="font-display fw-bold mb-1">Thanh Toán & Giao Hàng</h1>
          <p className="mb-0 opacity-85">
            Tồn kho được kiểm tra và trừ tự động trong cùng một giao dịch SQL Server an toàn.
          </p>
        </div>
      </section>

      <div className="container pb-5">
        <form onSubmit={handleSubmit}>
          <div className="row g-4">
            <div className="col-lg-7">
              <div className="xmas-card p-4">
                <h5 className="font-display fw-bold mb-3 d-flex align-items-center gap-2" style={{ color: "var(--xmas-green-dark)" }}>
                  <MapPin size={20} style={{ color: "var(--xmas-red)" }} />
                  Thông Tin Người Nhận
                </h5>

                {error && <div className="alert alert-danger py-2 small">{error}</div>}

                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">Họ và tên người nhận *</label>
                    <input
                      className="form-control"
                      name="hoTenNguoiNhan"
                      value={form.hoTenNguoiNhan}
                      onChange={handleChange}
                      placeholder="Nhập họ tên người nhận"
                      required
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">Số điện thoại nhận hàng *</label>
                    <input
                      className="form-control"
                      name="soDienThoaiNhan"
                      value={form.soDienThoaiNhan}
                      onChange={handleChange}
                      placeholder="vd: 0901234567"
                      required
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label small fw-semibold">Địa chỉ giao hàng *</label>
                    <textarea
                      rows="2"
                      className="form-control"
                      name="diaChiNhan"
                      value={form.diaChiNhan}
                      onChange={handleChange}
                      placeholder="Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành phố"
                      required
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label small fw-semibold">
                      Ghi chú đơn hàng / Lời chúc Giáng sinh
                    </label>
                    <textarea
                      rows="3"
                      className="form-control"
                      name="ghiChu"
                      value={form.ghiChu}
                      onChange={handleChange}
                      placeholder="Ví dụ: Giao giờ hành chính, viết thiệp chúc 'Giáng sinh an lành'..."
                    />
                  </div>
                </div>

                <div
                  className="mt-4 p-3 rounded-3 small d-flex align-items-start gap-2"
                  style={{ background: "var(--xmas-cream)", border: "1px solid var(--xmas-border)" }}
                >
                  <ShieldCheck size={18} className="text-success flex-shrink-0 mt-1" />
                  <div>
                    <strong>Phương thức thanh toán:</strong> Thanh toán khi nhận hàng (COD).
                    Đơn hàng được xác nhận và bảo vệ toàn vẹn bằng transaction trong cơ sở dữ liệu.
                  </div>
                </div>
              </div>
            </div>

            <div className="col-lg-5">
              <div className="xmas-card p-4">
                <h5 className="font-display fw-bold mb-3" style={{ color: "var(--xmas-green-dark)" }}>
                  Đơn Hàng Của Bạn ({cartItems.length} tựa sách)
                </h5>

                <div className="d-flex flex-column gap-3 mb-3 pb-3 border-bottom" style={{ maxHeight: 340, overflowY: "auto" }}>
                  {cartItems.map((item) => (
                    <div key={item.maChiTietGioHang} className="d-flex align-items-center gap-3">
                      <img
                        src={resolveBookImage(item.hinhAnh)}
                        alt={item.tenSach}
                        style={{ width: 46, height: 62, objectFit: "cover", borderRadius: 6 }}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = FALLBACK_BOOK_COVER;
                        }}
                      />
                      <div className="flex-grow-1 min-w-0">
                        <div className="fw-semibold small text-truncate">{item.tenSach}</div>
                        <div className="text-muted" style={{ fontSize: "0.78rem" }}>
                          {formatCurrency(item.giaBan)} × {item.soLuong}
                        </div>
                      </div>
                      <div className="fw-bold small">{formatCurrency(item.thanhTien)}</div>
                    </div>
                  ))}
                </div>

                <div className="d-flex justify-content-between small mb-2">
                  <span className="text-muted">Phí gói quà Giáng sinh</span>
                  <span className="text-success fw-semibold">
                    {totalPrice >= 300000 ? "Miễn phí" : "Không áp dụng"}
                  </span>
                </div>
                <div className="d-flex justify-content-between align-items-baseline mb-4">
                  <span className="fw-bold fs-6">Tổng thanh toán</span>
                  <span className="fw-bold fs-4" style={{ color: "var(--xmas-red)" }}>
                    {formatCurrency(totalPrice)}
                  </span>
                </div>

                <button
                  type="submit"
                  className="btn btn-xmas-primary w-100 py-2 rounded-pill d-inline-flex align-items-center justify-content-center gap-2"
                  disabled={submitting || hasStockIssue}
                >
                  <CheckCircle2 size={18} />
                  <span>{submitting ? "Đang xử lý đơn hàng..." : "Xác nhận đặt hàng"}</span>
                </button>

                <div className="text-center mt-3">
                  <Link to="/cart" className="small text-muted">
                    ← Quay lại giỏ hàng
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default Checkout;
