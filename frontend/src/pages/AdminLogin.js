import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Lock, ShieldCheck, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { getErrorMessage } from "../utils/formatters";
import { ChristmasTreeIcon } from "../components/ChristmasDecor";

function AdminLogin() {
  const navigate = useNavigate();
  const { login, logout } = useAuth();
  const { showToast } = useToast();

  const [identifier, setIdentifier] = useState("");
  const [matKhau, setMatKhau] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!identifier.trim() || !matKhau) {
      setError("Vui lòng nhập tài khoản quản trị và mật khẩu.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const data = await login(identifier.trim(), matKhau);
      if (data.user?.vaiTro !== "ADMIN") {
        logout();
        setError("Tài khoản này không có quyền quản trị (ADMIN).");
        return;
      }
      showToast(`Chào mừng Quản trị viên ${data.user.hoTen}!`);
      navigate("/admin", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="min-vh-100 d-flex align-items-center justify-content-center p-3"
      style={{
        background:
          "linear-gradient(135deg, #071e17 0%, #0f3d2e 55%, #591116 100%)",
      }}
    >
      <div className="xmas-card p-4 p-md-5 w-100" style={{ maxWidth: 460 }}>
        <div className="text-center mb-4">
          <ChristmasTreeIcon size={50} className="mb-2" />
          <div className="d-inline-flex align-items-center gap-1 badge rounded-pill px-3 py-2 mb-2" style={{ background: "var(--xmas-gold-soft)", color: "var(--xmas-green-dark)", border: "1px solid var(--xmas-gold)" }}>
            <ShieldCheck size={14} />
            Khu vực Quản trị
          </div>
          <h2 className="font-display fw-bold mb-1" style={{ color: "var(--xmas-green-dark)" }}>
            Christmas BookStore 2026
          </h2>
          <p className="small text-muted mb-0">Đăng nhập bằng tài khoản Quản trị viên (ADMIN)</p>
        </div>

        {error && <div className="alert alert-danger py-2 small">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label small fw-semibold">Tên đăng nhập / Email</label>
            <div className="input-group">
              <span className="input-group-text bg-white"><User size={16} className="text-muted" /></span>
              <input
                type="text"
                className="form-control"
                placeholder="admin hoặc admin@bookstore.vn"
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  setError("");
                }}
              />
            </div>
          </div>

          <div className="mb-4">
            <label className="form-label small fw-semibold">Mật khẩu</label>
            <div className="input-group">
              <span className="input-group-text bg-white"><Lock size={16} className="text-muted" /></span>
              <input
                type="password"
                className="form-control"
                placeholder="Nhập mật khẩu quản trị"
                value={matKhau}
                onChange={(e) => {
                  setMatKhau(e.target.value);
                  setError("");
                }}
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-xmas-green w-100 py-2 rounded-pill fw-bold"
            disabled={submitting}
          >
            {submitting ? "Đang xác thực..." : "Đăng nhập Quản trị"}
          </button>
        </form>

        <div className="text-center mt-4 small">
          <Link to="/" className="text-muted">← Quay lại cửa hàng</Link>
        </div>
      </div>
    </div>
  );
}

export default AdminLogin;
