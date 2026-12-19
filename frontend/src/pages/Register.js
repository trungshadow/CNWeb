import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserPlus, Sparkles, Gift } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { getErrorMessage } from "../utils/formatters";
import { ChristmasTreeIcon } from "../components/ChristmasDecor";

function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const { fetchCart } = useCart();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    hoTen: "",
    tenDangNhap: "",
    email: "",
    soDienThoai: "",
    diaChi: "",
    matKhau: "",
    xacNhanMatKhau: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.hoTen.trim() || !form.tenDangNhap.trim() || !form.email.trim() || !form.matKhau) {
      setError("Vui lòng điền đầy đủ các trường bắt buộc.");
      return;
    }
    if (!/^[a-zA-Z0-9._-]{3,50}$/.test(form.tenDangNhap.trim())) {
      setError("Tên đăng nhập gồm 3–50 ký tự, không dấu và không chứa khoảng trắng.");
      return;
    }
    if (form.matKhau.length < 6) {
      setError("Mật khẩu phải có ít nhất 6 ký tự.");
      return;
    }
    if (form.matKhau !== form.xacNhanMatKhau) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      await register({
        hoTen: form.hoTen.trim(),
        tenDangNhap: form.tenDangNhap.trim(),
        email: form.email.trim().toLowerCase(),
        soDienThoai: form.soDienThoai.trim() || undefined,
        diaChi: form.diaChi.trim() || undefined,
        matKhau: form.matKhau,
      });
      await fetchCart();
      showToast("Đăng ký thành công! Chào mừng bạn đến với Christmas BookStore 2026.");
      navigate("/", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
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
                  Thành viên mới
                </span>
                <h2 className="font-display fw-bold mb-3">
                  Tạo tài khoản mua sắm mùa Noel 2026
                </h2>
                <p className="small opacity-85 mb-0">
                  Mật khẩu của bạn được mã hóa bảo mật bằng chuẩn <strong>bcrypt</strong>{" "}
                  và lưu trữ trực tiếp trên SQL Server.
                </p>
              </div>
              <div className="small opacity-75 pt-4 d-flex align-items-center gap-2">
                <Gift size={16} style={{ color: "var(--xmas-gold-light)" }} />
                <span>Lưu lịch sử đơn hàng & địa chỉ giao nhận nhanh chóng.</span>
              </div>
            </div>

            <div className="col-md-7 p-4 p-lg-5">
              <h2 className="font-display fw-bold mb-1" style={{ color: "var(--xmas-green-dark)" }}>
                Đăng Ký Tài Khoản
              </h2>
              <p className="text-muted small mb-4">
                Các trường có dấu (*) là bắt buộc.
              </p>

              {error && <div className="alert alert-danger py-2 small">{error}</div>}

              <form onSubmit={handleSubmit} noValidate>
                <div className="row g-3">
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Họ và tên *</label>
                    <input
                      className="form-control"
                      name="hoTen"
                      placeholder="Nguyễn Văn An"
                      value={form.hoTen}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Tên đăng nhập *</label>
                    <input
                      className="form-control"
                      name="tenDangNhap"
                      placeholder="nguyenvanan"
                      value={form.tenDangNhap}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Email *</label>
                    <input
                      type="email"
                      className="form-control"
                      name="email"
                      placeholder="an@gmail.com"
                      value={form.email}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Số điện thoại</label>
                    <input
                      className="form-control"
                      name="soDienThoai"
                      placeholder="0901234567"
                      value={form.soDienThoai}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label small fw-semibold">Địa chỉ mặc định</label>
                    <input
                      className="form-control"
                      name="diaChi"
                      placeholder="Số nhà, đường, quận/huyện, tỉnh/thành phố"
                      value={form.diaChi}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Mật khẩu *</label>
                    <input
                      type="password"
                      className="form-control"
                      name="matKhau"
                      placeholder="Ít nhất 6 ký tự"
                      value={form.matKhau}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Xác nhận mật khẩu *</label>
                    <input
                      type="password"
                      className="form-control"
                      name="xacNhanMatKhau"
                      placeholder="Nhập lại mật khẩu"
                      value={form.xacNhanMatKhau}
                      onChange={handleChange}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-xmas-primary w-100 py-2 rounded-pill mt-4 d-inline-flex align-items-center justify-content-center gap-2"
                  disabled={submitting}
                >
                  <UserPlus size={17} />
                  <span>{submitting ? "Đang tạo tài khoản..." : "Đăng ký tài khoản"}</span>
                </button>
              </form>

              <p className="text-center mt-4 mb-0 small text-muted">
                Đã có tài khoản?{" "}
                <Link to="/login" className="fw-bold" style={{ color: "var(--xmas-red)" }}>
                  Đăng nhập ngay
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Register;
