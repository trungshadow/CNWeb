import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

function Register() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    fullName: "", email: "", password: "", confirmPassword: ""
  });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
    setError("");
    setMessage("");
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const fullName = formData.fullName.trim();
    const email = formData.email.trim().toLowerCase();
    const { password, confirmPassword } = formData;

    if (!fullName || !email || !password || !confirmPassword) {
      setError("Vui lòng nhập đầy đủ thông tin.");
      return;
    }
    if (password.length < 6) {
      setError("Mật khẩu phải có ít nhất 6 ký tự.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }

    let users = [];
    try {
      users = JSON.parse(localStorage.getItem("registeredUsers") || "[]");
    } catch {
      users = [];
    }

    if (users.some((item) => item.email.trim().toLowerCase() === email)) {
      setError("Email này đã được đăng ký.");
      return;
    }

    users.push({ fullName, email, password });
    localStorage.setItem("registeredUsers", JSON.stringify(users));
    setMessage("Đăng ký thành công! Đang chuyển đến đăng nhập...");
    setFormData({ fullName: "", email: "", password: "", confirmPassword: "" });
    setTimeout(() => navigate("/login"), 1200);
  };

  return (
    <div className="container my-5">
      <div className="row justify-content-center">
        <div className="col-md-6 col-lg-5">
          <div className="card shadow-sm p-4">
            <h2 className="text-center mb-4">Đăng ký tài khoản</h2>
            {error && <div className="alert alert-danger">{error}</div>}
            {message && <div className="alert alert-success">{message}</div>}
            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label">Họ và tên</label>
                <input className="form-control" name="fullName" value={formData.fullName}
                  onChange={handleChange} placeholder="Nhập họ và tên" />
              </div>
              <div className="mb-3">
                <label className="form-label">Email</label>
                <input className="form-control" type="email" name="email"
                  value={formData.email} onChange={handleChange} placeholder="Nhập email" />
              </div>
              <div className="mb-3">
                <label className="form-label">Mật khẩu</label>
                <input className="form-control" type="password" name="password"
                  value={formData.password} onChange={handleChange} placeholder="Ít nhất 6 ký tự" />
              </div>
              <div className="mb-3">
                <label className="form-label">Xác nhận mật khẩu</label>
                <input className="form-control" type="password" name="confirmPassword"
                  value={formData.confirmPassword} onChange={handleChange}
                  placeholder="Nhập lại mật khẩu" />
              </div>
              <button className="btn btn-primary w-100" type="submit">Đăng ký</button>
            </form>
            <p className="text-center mt-3 mb-0">
              Đã có tài khoản? <Link to="/login">Đăng nhập ngay</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Register;
