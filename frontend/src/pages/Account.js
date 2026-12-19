import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { KeyRound, Package, Save, User } from "lucide-react";
import { authApi, orderApi } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { formatCurrency, formatDate, getErrorMessage } from "../utils/formatters";
import { OrderStatusBadge } from "../components/StatusBadge";

function Account() {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();

  const [profile, setProfile] = useState({
    hoTen: "",
    soDienThoai: "",
    diaChi: "",
  });
  const [pwForm, setPwForm] = useState({
    matKhauCu: "",
    matKhauMoi: "",
    xacNhanMatKhauMoi: "",
  });
  const [orders, setOrders] = useState([]);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    if (user) {
      setProfile({
        hoTen: user.hoTen || "",
        soDienThoai: user.soDienThoai || "",
        diaChi: user.diaChi || "",
      });
    }
  }, [user]);

  useEffect(() => {
    orderApi
      .getMyOrders()
      .then((res) => setOrders((res.orders || []).slice(0, 5)))
      .catch(() => {});
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await authApi.updateProfile(profile);
      setUser(res.user);
      showToast("Cập nhật thông tin tài khoản thành công!");
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.matKhauMoi.length < 6) {
      showToast("Mật khẩu mới phải có ít nhất 6 ký tự.", "warning");
      return;
    }
    if (pwForm.matKhauMoi !== pwForm.xacNhanMatKhauMoi) {
      showToast("Mật khẩu xác nhận không khớp.", "warning");
      return;
    }
    setSavingPw(true);
    try {
      await authApi.changePassword({
        matKhauCu: pwForm.matKhauCu,
        matKhauMoi: pwForm.matKhauMoi,
      });
      setPwForm({ matKhauCu: "", matKhauMoi: "", xacNhanMatKhauMoi: "" });
      showToast("Đổi mật khẩu thành công!");
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div>
      <section className="xmas-page-banner">
        <div className="container">
          <div className="d-flex align-items-center gap-2 small text-uppercase fw-bold mb-1" style={{ color: "var(--xmas-gold-light)", letterSpacing: "0.1em" }}>
            <User size={14} />
            Christmas BookStore 2026
          </div>
          <h1 className="font-display fw-bold mb-1">Tài Khoản Của Tôi</h1>
          <p className="mb-0 opacity-85">Xin chào, {user?.hoTen} ({user?.email})</p>
        </div>
      </section>

      <div className="container pb-5">
        <div className="row g-4">
          <div className="col-lg-6">
            <div className="xmas-card p-4 mb-4">
              <h5 className="font-display fw-bold mb-3 d-flex align-items-center gap-2" style={{ color: "var(--xmas-green-dark)" }}>
                <User size={19} style={{ color: "var(--xmas-red)" }} />
                Thông Tin Cá Nhân
              </h5>
              <form onSubmit={handleSaveProfile}>
                <div className="row g-3">
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Tên đăng nhập</label>
                    <input className="form-control bg-light" value={user?.tenDangNhap || ""} disabled />
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Email</label>
                    <input className="form-control bg-light" value={user?.email || ""} disabled />
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Họ và tên</label>
                    <input
                      className="form-control"
                      value={profile.hoTen}
                      onChange={(e) => setProfile({ ...profile, hoTen: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Số điện thoại</label>
                    <input
                      className="form-control"
                      value={profile.soDienThoai}
                      onChange={(e) => setProfile({ ...profile, soDienThoai: e.target.value })}
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label small fw-semibold">Địa chỉ</label>
                    <textarea
                      rows="2"
                      className="form-control"
                      value={profile.diaChi}
                      onChange={(e) => setProfile({ ...profile, diaChi: e.target.value })}
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="btn btn-xmas-green rounded-pill px-4 mt-3 d-inline-flex align-items-center gap-2"
                  disabled={savingProfile}
                >
                  <Save size={16} />
                  <span>{savingProfile ? "Đang lưu..." : "Lưu thay đổi"}</span>
                </button>
              </form>
            </div>

            <div className="xmas-card p-4">
              <h5 className="font-display fw-bold mb-3 d-flex align-items-center gap-2" style={{ color: "var(--xmas-green-dark)" }}>
                <KeyRound size={19} style={{ color: "var(--xmas-gold)" }} />
                Đổi Mật Khẩu
              </h5>
              <form onSubmit={handleChangePassword}>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">Mật khẩu hiện tại</label>
                  <input
                    type="password"
                    className="form-control"
                    value={pwForm.matKhauCu}
                    onChange={(e) => setPwForm({ ...pwForm, matKhauCu: e.target.value })}
                    required
                  />
                </div>
                <div className="row g-3">
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Mật khẩu mới</label>
                    <input
                      type="password"
                      className="form-control"
                      value={pwForm.matKhauMoi}
                      onChange={(e) => setPwForm({ ...pwForm, matKhauMoi: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Xác nhận mật khẩu mới</label>
                    <input
                      type="password"
                      className="form-control"
                      value={pwForm.xacNhanMatKhauMoi}
                      onChange={(e) => setPwForm({ ...pwForm, xacNhanMatKhauMoi: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="btn btn-xmas-primary rounded-pill px-4 mt-3"
                  disabled={savingPw}
                >
                  {savingPw ? "Đang cập nhật..." : "Cập nhật mật khẩu"}
                </button>
              </form>
            </div>
          </div>

          <div className="col-lg-6">
            <div className="xmas-card p-4 h-100">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="font-display fw-bold mb-0 d-flex align-items-center gap-2" style={{ color: "var(--xmas-green-dark)" }}>
                  <Package size={19} style={{ color: "var(--xmas-red)" }} />
                  Đơn Hàng Gần Đây
                </h5>
                <Link to="/orders" className="small fw-semibold">
                  Xem tất cả →
                </Link>
              </div>

              {orders.length === 0 ? (
                <div className="text-center py-5 text-muted small">
                  Bạn chưa có đơn hàng nào.
                  <div className="mt-3">
                    <Link to="/books" className="btn btn-sm btn-xmas-outline rounded-pill px-3">
                      Khám phá sách
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {orders.map((order) => (
                    <Link
                      key={order.maDonHang}
                      to={`/orders/${order.maDonHang}`}
                      className="p-3 rounded-3 border text-decoration-none text-dark d-flex justify-content-between align-items-center gap-2"
                      style={{ background: "var(--xmas-cream)", borderColor: "var(--xmas-border)" }}
                    >
                      <div>
                        <div className="fw-bold small">Đơn hàng #{order.maDonHang}</div>
                        <div className="text-muted" style={{ fontSize: "0.78rem" }}>
                          {formatDate(order.ngayDat, true)}
                        </div>
                      </div>
                      <div className="text-end">
                        <div className="fw-bold small mb-1" style={{ color: "var(--xmas-red)" }}>
                          {formatCurrency(order.tongTien)}
                        </div>
                        <OrderStatusBadge status={order.trangThai} />
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Account;
