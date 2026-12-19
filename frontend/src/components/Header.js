import React from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  ShoppingCart,
  User,
  Gift,
  LogOut,
  ShieldCheck,
  Snowflake,
  Sparkles,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { ChristmasTreeIcon } from "./ChristmasDecor";

function Header({ snowEnabled, onToggleSnow }) {
  const { user, isAdmin, logout } = useAuth();
  const { totalQuantity } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    showToast("Đã đăng xuất khỏi tài khoản.");
    navigate("/");
  };

  return (
    <>
      <div className="xmas-topbar py-1">
        <div className="container d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div className="d-flex align-items-center gap-2">
            <Sparkles size={14} className="xmas-topbar-gold" />
            <span>
              Mùa lễ hội <strong>Christmas BookStore 2026</strong> —{" "}
              <span className="xmas-topbar-gold">Ưu đãi đến 25%</span> bộ sưu tập quà tặng Noel
            </span>
          </div>
          <div className="d-flex align-items-center gap-3">
            <span className="d-none d-md-inline opacity-75">
              Gói quà miễn phí cho đơn từ 300.000 ₫
            </span>
            <button
              type="button"
              onClick={onToggleSnow}
              className="btn btn-sm py-0 px-2 border-0 text-white d-inline-flex align-items-center gap-1"
              style={{ background: "rgba(255,255,255,0.14)", fontSize: "0.74rem", borderRadius: 999 }}
              title="Bật/tắt hiệu ứng tuyết rơi"
            >
              <Snowflake size={12} />
              {snowEnabled ? "Tắt tuyết" : "Bật tuyết"}
            </button>
          </div>
        </div>
      </div>

      <nav className="navbar navbar-expand-xl navbar-dark xmas-navbar py-2">
        <div className="container">
          <Link className="navbar-brand xmas-brand" to="/">
            <ChristmasTreeIcon size={34} />
            <span className="xmas-brand-text">
              <span className="xmas-brand-title">CHRISTMAS BOOKSTORE</span>
              <span className="xmas-brand-year">✦ Edition 2026 ✦</span>
            </span>
          </Link>

          <div className="d-flex align-items-center gap-2 order-xl-3">
            {!isAdmin && (
              <Link to="/cart" className="xmas-cart-btn">
                <ShoppingCart size={17} />
                <span className="d-none d-sm-inline">Giỏ hàng</span>
                <span className="xmas-cart-badge">{totalQuantity}</span>
              </Link>
            )}

            {user ? (
              <div className="dropdown">
                <button
                  className="btn btn-sm dropdown-toggle d-inline-flex align-items-center gap-2 rounded-pill px-3"
                  style={{
                    background: "rgba(231, 203, 131, 0.16)",
                    border: "1px solid rgba(231, 203, 131, 0.55)",
                    color: "#fff",
                  }}
                  type="button"
                  data-bs-toggle="dropdown"
                  aria-expanded="false"
                >
                  <User size={15} />
                  <span className="d-none d-md-inline" style={{ maxWidth: 120, overflow: "hidden", textOverflow: "ellipsis" }}>
                    {user.hoTen}
                  </span>
                </button>
                <ul className="dropdown-menu dropdown-menu-end shadow border-0 mt-2">
                  <li className="px-3 py-2 border-bottom">
                    <div className="fw-bold small">{user.hoTen}</div>
                    <div className="text-muted" style={{ fontSize: "0.76rem" }}>
                      {user.email}
                    </div>
                  </li>
                  {isAdmin ? (
                    <li>
                      <Link className="dropdown-item d-flex align-items-center gap-2 py-2" to="/admin">
                        <ShieldCheck size={16} className="text-success" />
                        Trang quản trị
                      </Link>
                    </li>
                  ) : (
                    <>
                      <li>
                        <Link className="dropdown-item d-flex align-items-center gap-2 py-2" to="/account">
                          <User size={16} />
                          Tài khoản của tôi
                        </Link>
                      </li>
                      <li>
                        <Link className="dropdown-item d-flex align-items-center gap-2 py-2" to="/orders">
                          <Gift size={16} />
                          Đơn hàng của tôi
                        </Link>
                      </li>
                    </>
                  )}
                  <li>
                    <hr className="dropdown-divider my-1" />
                  </li>
                  <li>
                    <button
                      className="dropdown-item text-danger d-flex align-items-center gap-2 py-2"
                      onClick={handleLogout}
                    >
                      <LogOut size={16} />
                      Đăng xuất
                    </button>
                  </li>
                </ul>
              </div>
            ) : (
              <div className="d-none d-sm-flex align-items-center gap-2">
                <Link to="/login" className="btn btn-sm btn-outline-light rounded-pill px-3">
                  Đăng nhập
                </Link>
                <Link to="/register" className="btn btn-sm btn-xmas-gold rounded-pill px-3">
                  Đăng ký
                </Link>
              </div>
            )}

            <button
              className="navbar-toggler border-0"
              type="button"
              data-bs-toggle="collapse"
              data-bs-target="#mainNavbar"
              aria-controls="mainNavbar"
              aria-expanded="false"
              aria-label="Mở menu"
            >
              <span className="navbar-toggler-icon"></span>
            </button>
          </div>

          <div className="collapse navbar-collapse order-xl-2" id="mainNavbar">
            <ul className="navbar-nav mx-auto align-items-xl-center gap-1 py-2 py-xl-0">
              <li className="nav-item">
                <NavLink className="nav-link xmas-nav-link" to="/" end>
                  Trang chủ
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link xmas-nav-link" to="/books">
                  Sách
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link xmas-nav-link" to="/categories">
                  Danh mục
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link xmas-nav-link" to="/books?collection=bestseller">
                  Bán chạy
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link xmas-nav-link" to="/books?sort=newest">
                  Mới về
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink
                  className="nav-link xmas-nav-link xmas-nav-link-holiday d-inline-flex align-items-center gap-1"
                  to="/books?collection=christmas"
                >
                  <Gift size={14} />
                  Giáng sinh 2026
                </NavLink>
              </li>
              {!isAdmin && (
                <li className="nav-item d-xl-none">
                  <NavLink className="nav-link xmas-nav-link" to="/account">
                    Tài khoản
                  </NavLink>
                </li>
              )}
              {!user && (
                <li className="nav-item d-sm-none mt-2 d-flex gap-2">
                  <Link to="/login" className="btn btn-sm btn-outline-light rounded-pill px-3">
                    Đăng nhập
                  </Link>
                  <Link to="/register" className="btn btn-sm btn-xmas-gold rounded-pill px-3">
                    Đăng ký
                  </Link>
                </li>
              )}
            </ul>
          </div>
        </div>
      </nav>
    </>
  );
}

export default Header;
