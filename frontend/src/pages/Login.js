import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Gift, Lock, LogIn, Mail, Sparkles } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { getErrorMessage } from "../utils/formatters";
import { ChristmasTreeIcon } from "../components/ChristmasDecor";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const { fetchCart } = useCart();
  const { showToast } = useToast();

  const [identifier, setIdentifier] = useState("");
  const [matKhau, setMatKhau] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!identifier.trim() || !matKhau) {
      setError("Vui lòng nhập email/tên đăng nhập và mật khẩu.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const data = await login(identifier.trim(), matKhau);
      await fetchCart();

      if (data.cartMerge?.warning) {
        showToast(data.cartMerge.warning, "warning", 5500);
      } else if (data.cartMerge?.merged) {
        showToast("Đăng nhập thành công! Giỏ hàng của bạn đã được gộp tự động.");
      } else {
        showToast(`Chào mừng trở lại, ${data.user.hoTen}!`);
      }

      if (data.user.vaiTro === "ADMIN") {
        navigate("/admin", { replace: true });
      } else {
        const redirectTo = location.state?.from || "/";
        navigate(redirectTo, { replace: true });
      }
    } catch (err) {
      setError(getErrorMessage(err, "Đăng nhập thất bại. Vui lòng kiểm tra thông tin."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-lg-10 col-xl-9">
          <div className="xmas-auth-card row g-0">
            <div className="col-md-5 xmas-auth-side p-4 p-lg-5 d-flex flex-column justify-content-between">
              <div>
                <ChristmasTreeIcon size={54} className="mb-3" />
                <span className="xmas-pill mb-3">
                  <Sparkles size={12} />
                  Noel 2026
                </span>
                <h2 className="font-display fw-bold mb-3">
                  Chào mừng trở lại Christmas BookStore 2026
                </h2>
                <p className="small opacity-85 mb-0">
                  Đăng nhập để đồng bộ giỏ hàng, theo dõi đơn hàng và tận hưởng
                  dịch vụ gói quà Giáng sinh cao cấp.
                </p>
              </div>
              <div className="small opacity-75 pt-4 d-flex align-items-center gap-2">
                <Gift size={16} style={{ color: "var(--xmas-gold-light)" }} />
                <span>Giỏ hàng khách của bạn sẽ được gộp an toàn sau khi đăng nhập.</span>
              </div>
            </div>

            <div className="col-md-7 p-4 p-lg-5">
              <h2 className="font-display fw-bold mb-1" style={{ color: "var(--xmas-green-dark)" }}>
                Đăng Nhập
              </h2>
              <p className="text-muted small mb-4">
                Sử dụng email hoặc tên đăng nhập đã đăng ký.
              </p>

              {error && <div className="alert alert-danger py-2 small">{error}</div>}

              <form onSubmit={handleSubmit} noValidate>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">
                    Email hoặc tên đăng nhập
                  </label>
                  <div className="input-group">
                    <span className="input-group-text bg-white">
                      <Mail size={16} className="text-muted" />
                    </span>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="vd: an@gmail.com hoặc khachhang01"
                      value={identifier}
                      onChange={(e) => {
                        setIdentifier(e.target.value);
                        setError("");
                      }}
                      autoComplete="username"
                    />
                  </div>
                </div>

                <div className="mb-4">
                  <label className="form-label small fw-semibold">Mật khẩu</label>
                  <div className="input-group">
                    <span className="input-group-text bg-white">
                      <Lock size={16} className="text-muted" />
                    </span>
                    <input
                      type="password"
                      className="form-control"
                      placeholder="Nhập mật khẩu"
                      value={matKhau}
                      onChange={(e) => {
                        setMatKhau(e.target.value);
                        setError("");
                      }}
                      autoComplete="current-password"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-xmas-primary w-100 py-2 rounded-pill d-inline-flex align-items-center justify-content-center gap-2"
                  disabled={submitting}
                >
                  <LogIn size={17} />
                  <span>{submitting ? "Đang đăng nhập..." : "Đăng nhập"}</span>
                </button>
              </form>

              <div className="text-center mt-4 small">
                <p className="mb-2 text-muted">
                  Chưa có tài khoản?{" "}
                  <Link to="/register" className="fw-bold" style={{ color: "var(--xmas-red)" }}>
                    Đăng ký ngay
                  </Link>
                </p>
                <Link to="/admin/login" className="text-muted">
                  Đăng nhập dành cho Quản trị viên →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
