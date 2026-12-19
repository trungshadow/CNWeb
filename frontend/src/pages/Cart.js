import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Gift,
  Minus,
  Plus,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import {
  FALLBACK_BOOK_COVER,
  formatCurrency,
  getErrorMessage,
  resolveBookImage,
} from "../utils/formatters";
import { EmptyState, LoadingState } from "../components/LoadingState";

function Cart() {
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin } = useAuth();
  const {
    cartItems,
    totalQuantity,
    subtotal,
    totalPrice,
    hasStockIssue,
    loading,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart();
  const { showToast } = useToast();
  const [busyId, setBusyId] = useState(null);

  if (isAdmin) {
    return (
      <div className="container py-5">
        <EmptyState
          title="Tài khoản quản trị không dùng giỏ hàng"
          description="Vui lòng đăng nhập bằng tài khoản khách hàng để mua sắm hoặc chuyển về bảng điều khiển quản trị."
          action={
            <Link to="/admin" className="btn btn-xmas-green rounded-pill px-4">
              Về trang quản trị
            </Link>
          }
        />
      </div>
    );
  }

  const handleQtyChange = async (item, newQty) => {
    if (newQty <= 0) {
      return handleRemove(item.maChiTietGioHang);
    }
    setBusyId(item.maChiTietGioHang);
    try {
      await updateQuantity(item.maChiTietGioHang, newQty);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleRemove = async (cartItemId) => {
    setBusyId(cartItemId);
    try {
      await removeFromCart(cartItemId);
      showToast("Đã xóa sách khỏi giỏ hàng.");
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleClear = async () => {
    if (!window.confirm("Bạn có chắc muốn xóa toàn bộ sản phẩm trong giỏ hàng?")) return;
    try {
      await clearCart();
      showToast("Đã làm trống giỏ hàng.");
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  const handleCheckoutClick = () => {
    if (hasStockIssue) {
      showToast("Vui lòng điều chỉnh hoặc xóa các sách vượt quá tồn kho trước khi thanh toán.", "warning");
      return;
    }
    if (!isAuthenticated) {
      showToast("Vui lòng đăng nhập để hoàn tất đặt hàng. Giỏ hàng của bạn sẽ được giữ nguyên!", "warning");
      navigate("/login", { state: { from: "/checkout" } });
      return;
    }
    navigate("/checkout");
  };

  const qualifiesGiftWrap = subtotal >= 300000;

  return (
    <div>
      <section className="xmas-page-banner">
        <div className="container">
          <div className="d-flex align-items-center gap-2 small text-uppercase fw-bold mb-1" style={{ color: "var(--xmas-gold-light)", letterSpacing: "0.1em" }}>
            <ShoppingCart size={14} />
            Christmas BookStore 2026
          </div>
          <h1 className="font-display fw-bold mb-1">Giỏ Hàng Của Bạn</h1>
          <p className="mb-0 opacity-85">
            {totalQuantity > 0
              ? `Bạn đang có ${totalQuantity} cuốn sách trong giỏ hàng.`
              : "Chọn những tựa sách yêu thích để làm quà Giáng sinh 2026."}
          </p>
        </div>
      </section>

      <div className="container pb-5">
        {loading ? (
          <LoadingState message="Đang đồng bộ giỏ hàng..." />
        ) : cartItems.length === 0 ? (
          <EmptyState
            title="Giỏ hàng của bạn đang trống"
            description="Hãy ghé qua kệ sách Giáng sinh 2026 để chọn những tựa sách tuyệt vời nhất!"
            action={
              <Link to="/books" className="btn btn-xmas-primary rounded-pill px-4">
                Khám phá sách ngay
              </Link>
            }
          />
        ) : (
          <div className="row g-4">
            <div className="col-lg-8">
              {hasStockIssue && (
                <div className="alert alert-warning d-flex align-items-start gap-2 mb-3">
                  <AlertTriangle size={18} className="mt-1 flex-shrink-0" />
                  <div className="small">
                    Một số sách trong giỏ hàng hiện vượt quá số lượng tồn kho hoặc đã ngừng bán.
                    Vui lòng cập nhật trước khi tiến hành đặt hàng.
                  </div>
                </div>
              )}

              <div className="xmas-card overflow-hidden">
                <div className="table-responsive">
                  <table className="table align-middle mb-0">
                    <thead style={{ background: "var(--xmas-cream)" }}>
                      <tr className="small text-uppercase text-muted">
                        <th className="ps-4 py-3">Sách</th>
                        <th className="py-3">Đơn giá</th>
                        <th className="py-3 text-center">Số lượng</th>
                        <th className="py-3 text-end">Thành tiền</th>
                        <th className="pe-4 py-3 text-end">Xóa</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cartItems.map((item) => (
                        <tr key={item.maChiTietGioHang}>
                          <td className="ps-4 py-3">
                            <div className="d-flex align-items-center gap-3">
                              <img
                                src={resolveBookImage(item.hinhAnh)}
                                alt={item.tenSach}
                                style={{
                                  width: 56,
                                  height: 76,
                                  objectFit: "cover",
                                  borderRadius: 6,
                                  boxShadow: "0 4px 10px rgba(0,0,0,0.12)",
                                }}
                                onError={(e) => {
                                  e.currentTarget.onerror = null;
                                  e.currentTarget.src = FALLBACK_BOOK_COVER;
                                }}
                              />
                              <div>
                                <Link
                                  to={`/books/${item.maSach}`}
                                  className="fw-bold text-dark d-block"
                                >
                                  {item.tenSach}
                                </Link>
                                <span className="small text-muted d-block">{item.tacGia}</span>
                                {!item.trangThaiSach ? (
                                  <span className="badge bg-danger-subtle text-danger small mt-1">
                                    Ngừng bán
                                  </span>
                                ) : item.soLuong > item.soLuongTon ? (
                                  <span className="badge bg-warning text-dark small mt-1">
                                    Chỉ còn {item.soLuongTon} cuốn
                                  </span>
                                ) : (
                                  <span className="small text-success">
                                    Còn {item.soLuongTon} trong kho
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="fw-medium">
                            {formatCurrency(item.giaBan)}
                            {item.giaGoc && item.giaGoc > item.giaBan && (
                              <div className="xmas-price-old">{formatCurrency(item.giaGoc)}</div>
                            )}
                          </td>
                          <td className="text-center">
                            <div className="d-inline-flex align-items-center border rounded-pill px-1 bg-white">
                              <button
                                className="btn btn-sm border-0 p-1"
                                disabled={busyId === item.maChiTietGioHang}
                                onClick={() => handleQtyChange(item, item.soLuong - 1)}
                                aria-label="Giảm"
                              >
                                <Minus size={14} />
                              </button>
                              <span className="px-2 fw-bold small">{item.soLuong}</span>
                              <button
                                className="btn btn-sm border-0 p-1"
                                disabled={
                                  busyId === item.maChiTietGioHang ||
                                  item.soLuong >= item.soLuongTon
                                }
                                onClick={() => handleQtyChange(item, item.soLuong + 1)}
                                aria-label="Tăng"
                              >
                                <Plus size={14} />
                              </button>
                            </div>
                          </td>
                          <td className="text-end fw-bold" style={{ color: "var(--xmas-red)" }}>
                            {formatCurrency(item.thanhTien)}
                          </td>
                          <td className="pe-4 text-end">
                            <button
                              className="btn btn-sm btn-outline-danger rounded-circle p-2"
                              disabled={busyId === item.maChiTietGioHang}
                              onClick={() => handleRemove(item.maChiTietGioHang)}
                              aria-label="Xóa sách"
                            >
                              <Trash2 size={15} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="p-3 bg-white border-top d-flex flex-wrap justify-content-between gap-2">
                  <Link to="/books" className="btn btn-sm btn-xmas-outline rounded-pill px-3">
                    ← Tiếp tục mua sách
                  </Link>
                  <button
                    className="btn btn-sm btn-outline-danger rounded-pill px-3"
                    onClick={handleClear}
                  >
                    Xóa toàn bộ giỏ hàng
                  </button>
                </div>
              </div>
            </div>

            <div className="col-lg-4">
              <div className="xmas-card p-4 position-sticky" style={{ top: 90 }}>
                <h5 className="font-display fw-bold mb-3" style={{ color: "var(--xmas-green-dark)" }}>
                  Tóm Tắt Đơn Hàng
                </h5>

                <div className="d-flex justify-content-between small mb-2">
                  <span className="text-muted">Số lượng sản phẩm</span>
                  <span className="fw-semibold">{totalQuantity} cuốn</span>
                </div>
                <div className="d-flex justify-content-between small mb-2">
                  <span className="text-muted">Tạm tính</span>
                  <span className="fw-semibold">{formatCurrency(subtotal)}</span>
                </div>
                <div className="d-flex justify-content-between small mb-3 pb-3 border-bottom">
                  <span className="text-muted">Gói quà Giáng sinh</span>
                  <span className={qualifiesGiftWrap ? "text-success fw-semibold" : "text-muted"}>
                    {qualifiesGiftWrap ? "Miễn phí" : "Đơn từ 300.000 ₫"}
                  </span>
                </div>

                <div className="d-flex justify-content-between align-items-baseline mb-4">
                  <span className="fw-bold">Tổng cộng</span>
                  <span className="fw-bold fs-4" style={{ color: "var(--xmas-red)" }}>
                    {formatCurrency(totalPrice)}
                  </span>
                </div>

                <button
                  type="button"
                  className="btn btn-xmas-primary w-100 py-2 rounded-pill d-inline-flex align-items-center justify-content-center gap-2"
                  onClick={handleCheckoutClick}
                  disabled={hasStockIssue}
                >
                  <span>{isAuthenticated ? "Tiến hành đặt hàng" : "Đăng nhập để đặt hàng"}</span>
                  <ArrowRight size={17} />
                </button>

                <div
                  className="mt-3 p-3 rounded-3 small d-flex align-items-start gap-2"
                  style={{ background: "var(--xmas-gold-soft)", border: "1px solid var(--xmas-border)" }}
                >
                  <Gift size={18} style={{ color: "var(--xmas-red)" }} className="flex-shrink-0 mt-1" />
                  <div>
                    {qualifiesGiftWrap
                      ? "Đơn hàng đủ điều kiện tặng kèm gói quà Giáng sinh 2026 & thiệp chúc!"
                      : `Mua thêm ${formatCurrency(300000 - subtotal)} để nhận gói quà Noel miễn phí.`}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Cart;
