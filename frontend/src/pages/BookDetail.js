import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  Calendar,
  Gift,
  Minus,
  Plus,
  ShoppingBag,
  ShoppingCart,
  User,
} from "lucide-react";
import { catalogApi } from "../services/api";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import {
  FALLBACK_BOOK_COVER,
  formatCurrency,
  getErrorMessage,
  resolveBookImage,
} from "../utils/formatters";
import BookCard from "../components/BookCard";
import { StockBadge } from "../components/StatusBadge";
import { ErrorState, LoadingState } from "../components/LoadingState";

function BookDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { isAdmin } = useAuth();
  const { showToast } = useToast();

  const [book, setBook] = useState(null);
  const [relatedBooks, setRelatedBooks] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");

  const loadBook = useCallback(async () => {
    setLoading(true);
    setError("");
    setQuantity(1);
    try {
      const res = await catalogApi.getBookById(id);
      setBook(res.book);
      setRelatedBooks(res.relatedBooks || []);
    } catch (err) {
      setError(getErrorMessage(err, "Không tìm thấy thông tin sách."));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadBook();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [loadBook]);

  const handleAdd = async (goToCart = false) => {
    if (!book) return;
    if (isAdmin) {
      showToast("Tài khoản quản trị không sử dụng giỏ hàng mua sắm.", "warning");
      return;
    }
    setAdding(true);
    try {
      await addToCart(book.maSach, quantity);
      showToast(`Đã thêm ${quantity} cuốn "${book.tenSach}" vào giỏ hàng!`);
      if (goToCart) navigate("/cart");
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setAdding(false);
    }
  };

  if (loading) return <LoadingState message="Đang tải chi tiết sách..." />;
  if (error || !book) {
    return (
      <div className="container py-5">
        <ErrorState message={error} onRetry={loadBook} />
        <div className="text-center mt-3">
          <Link to="/books" className="btn btn-xmas-outline rounded-pill px-4">
            <ArrowLeft size={16} className="me-1" />
            Quay lại danh sách sách
          </Link>
        </div>
      </div>
    );
  }

  const outOfStock = book.soLuongTon <= 0;

  return (
    <div className="container py-4 py-md-5">
      <nav aria-label="breadcrumb" className="mb-4 small">
        <ol className="breadcrumb mb-0">
          <li className="breadcrumb-item"><Link to="/">Trang chủ</Link></li>
          <li className="breadcrumb-item"><Link to="/books">Sách</Link></li>
          <li className="breadcrumb-item">
            <Link to={`/books?categoryId=${book.maDanhMuc}`}>{book.tenDanhMuc}</Link>
          </li>
          <li className="breadcrumb-item active" aria-current="page">{book.tenSach}</li>
        </ol>
      </nav>

      <div className="xmas-card p-3 p-md-5 mb-5">
        <div className="row g-4 g-lg-5 align-items-start">
          <div className="col-lg-5">
            <div className="xmas-detail-cover-wrap position-relative">
              {book.phanTramGiam > 0 && (
                <span
                  className="xmas-badge-sale position-absolute"
                  style={{ top: 18, left: 18, fontSize: "0.85rem", padding: "0.35rem 0.75rem" }}
                >
                  Giảm -{book.phanTramGiam}%
                </span>
              )}
              <img
                src={resolveBookImage(book.hinhAnh)}
                alt={book.tenSach}
                className="xmas-detail-cover"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = FALLBACK_BOOK_COVER;
                }}
              />
            </div>
          </div>

          <div className="col-lg-7">
            <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
              <Link
                to={`/books?categoryId=${book.maDanhMuc}`}
                className="badge rounded-pill px-3 py-2 text-decoration-none"
                style={{ background: "var(--xmas-green)", color: "var(--xmas-gold-light)" }}
              >
                {book.tenDanhMuc}
              </Link>
              {book.laSachGiangSinh && (
                <span className="xmas-badge-gift py-1 px-3">
                  <Gift size={13} />
                  Quà tặng Giáng sinh 2026
                </span>
              )}
              <StockBadge quantity={book.soLuongTon} />
            </div>

            <h1 className="font-display fw-bold mb-3" style={{ color: "var(--xmas-green-dark)" }}>
              {book.tenSach}
            </h1>

            <div className="row g-3 mb-4 small text-muted">
              <div className="col-sm-6 d-flex align-items-center gap-2">
                <User size={16} style={{ color: "var(--xmas-gold)" }} />
                <span>Tác giả: <strong className="text-dark">{book.tacGia}</strong></span>
              </div>
              <div className="col-sm-6 d-flex align-items-center gap-2">
                <Building2 size={16} style={{ color: "var(--xmas-gold)" }} />
                <span>NXB: <strong className="text-dark">{book.nhaXuatBan || "Đang cập nhật"}</strong></span>
              </div>
              <div className="col-sm-6 d-flex align-items-center gap-2">
                <Calendar size={16} style={{ color: "var(--xmas-gold)" }} />
                <span>Năm xuất bản: <strong className="text-dark">{book.namXuatBan || "—"}</strong></span>
              </div>
              {book.daBan > 0 && (
                <div className="col-sm-6 d-flex align-items-center gap-2">
                  <ShoppingBag size={16} style={{ color: "var(--xmas-gold)" }} />
                  <span>Đã bán: <strong className="text-dark">{book.daBan} cuốn</strong></span>
                </div>
              )}
            </div>

            <div
              className="p-3 rounded-4 mb-4 d-flex flex-wrap align-items-baseline gap-3"
              style={{ background: "var(--xmas-cream)", border: "1px solid var(--xmas-border)" }}
            >
              <span className="fw-bold fs-2" style={{ color: "var(--xmas-red)" }}>
                {formatCurrency(book.giaBan)}
              </span>
              {book.giaGoc && book.giaGoc > book.giaBan && (
                <>
                  <span className="text-muted text-decoration-line-through fs-5">
                    {formatCurrency(book.giaGoc)}
                  </span>
                  <span className="badge bg-danger-subtle text-danger rounded-pill">
                    Tiết kiệm {formatCurrency(book.giaGoc - book.giaBan)}
                  </span>
                </>
              )}
            </div>

            <div className="mb-4">
              <h6 className="fw-bold mb-2">Giới thiệu sách</h6>
              <p className="text-muted mb-0" style={{ lineHeight: 1.75 }}>
                {book.moTa || "Nội dung giới thiệu sách đang được cập nhật."}
              </p>
            </div>

            {!outOfStock && !isAdmin && (
              <div className="mb-4">
                <label className="form-label small fw-semibold d-block">Số lượng</label>
                <div className="d-inline-flex align-items-center border rounded-pill bg-white px-2 py-1">
                  <button
                    type="button"
                    className="btn btn-sm border-0 rounded-circle"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    aria-label="Giảm số lượng"
                  >
                    <Minus size={16} />
                  </button>
                  <input
                    type="number"
                    min="1"
                    max={book.soLuongTon}
                    value={quantity}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isNaN(val)) {
                        setQuantity(Math.max(1, Math.min(book.soLuongTon, Math.floor(val))));
                      }
                    }}
                    className="form-control form-control-sm border-0 text-center fw-bold"
                    style={{ width: 64 }}
                  />
                  <button
                    type="button"
                    className="btn btn-sm border-0 rounded-circle"
                    onClick={() => setQuantity((q) => Math.min(book.soLuongTon, q + 1))}
                    disabled={quantity >= book.soLuongTon}
                    aria-label="Tăng số lượng"
                  >
                    <Plus size={16} />
                  </button>
                </div>
                <span className="ms-3 small text-muted">
                  Tối đa {book.soLuongTon} sản phẩm có sẵn
                </span>
              </div>
            )}

            <div className="d-flex flex-wrap gap-3">
              <button
                type="button"
                className="btn btn-xmas-primary btn-lg rounded-pill px-4 d-inline-flex align-items-center gap-2"
                onClick={() => handleAdd(false)}
                disabled={adding || outOfStock || isAdmin}
              >
                <ShoppingCart size={18} />
                <span>
                  {outOfStock
                    ? "Tạm hết hàng"
                    : adding
                    ? "Đang thêm..."
                    : "Thêm vào giỏ hàng"}
                </span>
              </button>
              {!outOfStock && !isAdmin && (
                <button
                  type="button"
                  className="btn btn-xmas-green btn-lg rounded-pill px-4"
                  onClick={() => handleAdd(true)}
                  disabled={adding}
                >
                  Mua ngay
                </button>
              )}
            </div>

            <div className="mt-4 pt-3 border-top small text-muted d-flex align-items-center gap-2">
              <Gift size={16} style={{ color: "var(--xmas-red)" }} />
              <span>Miễn phí gói quà Giáng sinh 2026 & thiệp chúc cho đơn từ 300.000 ₫.</span>
            </div>
          </div>
        </div>
      </div>

      {relatedBooks.length > 0 && (
        <section>
          <div className="xmas-section-header">
            <div>
              <div className="xmas-section-eyebrow">Cùng thể loại</div>
              <h2 className="xmas-section-title">Sách Liên Quan</h2>
            </div>
          </div>
          <div className="row g-4">
            {relatedBooks.map((item) => (
              <div className="col-6 col-md-4 col-lg-3" key={item.maSach}>
                <BookCard book={item} />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default BookDetail;
