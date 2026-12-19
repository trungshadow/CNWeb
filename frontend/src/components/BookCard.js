import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Gift, ShoppingCart, Eye } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import {
  FALLBACK_BOOK_COVER,
  formatCurrency,
  getErrorMessage,
  resolveBookImage,
} from "../utils/formatters";

function BookCard({ book }) {
  const { addToCart } = useCart();
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const [adding, setAdding] = useState(false);

  const outOfStock = Number(book.soLuongTon || 0) <= 0;

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    if (isAdmin) {
      showToast("Tài khoản quản trị không thể thêm sách vào giỏ hàng.", "warning");
      return;
    }
    if (outOfStock) {
      showToast("Sản phẩm hiện tạm hết hàng.", "warning");
      return;
    }

    setAdding(true);
    try {
      await addToCart(book.maSach, 1);
      showToast(`Đã thêm "${book.tenSach}" vào giỏ hàng!`);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setAdding(false);
    }
  };

  return (
    <article className="xmas-book-card">
      <Link to={`/books/${book.maSach}`} className="xmas-book-media">
        <div className="xmas-book-badges">
          <div>
            {book.phanTramGiam > 0 && (
              <span className="xmas-badge-sale">-{book.phanTramGiam}%</span>
            )}
          </div>
          <div>
            {book.laSachGiangSinh && (
              <span className="xmas-badge-gift">
                <Gift size={11} />
                Noel 2026
              </span>
            )}
          </div>
        </div>
        <img
          src={resolveBookImage(book.hinhAnh)}
          alt={book.tenSach}
          className="xmas-book-img"
          loading="lazy"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = FALLBACK_BOOK_COVER;
          }}
        />
      </Link>

      <div className="p-3 d-flex flex-column flex-grow-1">
        <div className="d-flex justify-content-between align-items-center gap-2 mb-1">
          <span className="xmas-book-category text-truncate">{book.tenDanhMuc}</span>
          {outOfStock ? (
            <span className="badge bg-danger-subtle text-danger" style={{ fontSize: "0.66rem" }}>
              Hết hàng
            </span>
          ) : book.soLuongTon <= 10 ? (
            <span className="badge bg-warning-subtle text-warning-emphasis" style={{ fontSize: "0.66rem" }}>
              Còn {book.soLuongTon}
            </span>
          ) : null}
        </div>

        <Link to={`/books/${book.maSach}`} className="text-decoration-none">
          <h3 className="xmas-book-title mb-1">{book.tenSach}</h3>
        </Link>

        <p className="text-muted small mb-2 text-truncate">
          {book.tacGia}
        </p>

        <div className="mt-auto pt-2 border-top" style={{ borderColor: "var(--xmas-border)" }}>
          <div className="d-flex align-items-baseline gap-2 mb-2 flex-wrap">
            <span className="xmas-price">{formatCurrency(book.giaBan)}</span>
            {book.giaGoc && book.giaGoc > book.giaBan && (
              <span className="xmas-price-old">{formatCurrency(book.giaGoc)}</span>
            )}
          </div>

          <div className="d-flex gap-2">
            <button
              type="button"
              className="btn btn-xmas-primary btn-sm flex-grow-1 d-inline-flex align-items-center justify-content-center gap-1"
              onClick={handleQuickAdd}
              disabled={adding || outOfStock}
            >
              <ShoppingCart size={14} />
              <span>{outOfStock ? "Hết hàng" : adding ? "Đang thêm..." : "Thêm giỏ"}</span>
            </button>
            <Link
              to={`/books/${book.maSach}`}
              className="btn btn-sm btn-xmas-outline d-inline-flex align-items-center justify-content-center px-2"
              title="Xem chi tiết"
              aria-label={`Xem chi tiết ${book.tenSach}`}
            >
              <Eye size={15} />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

export default BookCard;
