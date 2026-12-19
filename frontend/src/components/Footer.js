import React from "react";
import { Link } from "react-router-dom";
import { Mail, MapPin, Phone, Gift, Truck, ShieldCheck, Clock } from "lucide-react";
import { ChristmasTreeIcon } from "./ChristmasDecor";

function Footer() {
  return (
    <footer className="xmas-footer mt-5 pt-5 pb-4">
      <div className="container">
        <div className="row g-4 pb-4 border-bottom" style={{ borderColor: "rgba(231, 203, 131, 0.22)" }}>
          <div className="col-6 col-md-3 d-flex align-items-center gap-3">
            <Gift size={26} style={{ color: "var(--xmas-gold-light)" }} className="flex-shrink-0" />
            <div>
              <div className="fw-bold small text-white">Gói quà Giáng sinh</div>
              <div className="opacity-75" style={{ fontSize: "0.78rem" }}>Ruy băng đỏ & thiệp chúc Noel</div>
            </div>
          </div>
          <div className="col-6 col-md-3 d-flex align-items-center gap-3">
            <Truck size={26} style={{ color: "var(--xmas-gold-light)" }} className="flex-shrink-0" />
            <div>
              <div className="fw-bold small text-white">Giao hàng toàn quốc</div>
              <div className="opacity-75" style={{ fontSize: "0.78rem" }}>Đóng gói cẩn thận, nhanh chóng</div>
            </div>
          </div>
          <div className="col-6 col-md-3 d-flex align-items-center gap-3">
            <ShieldCheck size={26} style={{ color: "var(--xmas-gold-light)" }} className="flex-shrink-0" />
            <div>
              <div className="fw-bold small text-white">Sách chính hãng 100%</div>
              <div className="opacity-75" style={{ fontSize: "0.78rem" }}>Hoàn tiền nếu sản phẩm lỗi</div>
            </div>
          </div>
          <div className="col-6 col-md-3 d-flex align-items-center gap-3">
            <Clock size={26} style={{ color: "var(--xmas-gold-light)" }} className="flex-shrink-0" />
            <div>
              <div className="fw-bold small text-white">Hỗ trợ mùa lễ hội</div>
              <div className="opacity-75" style={{ fontSize: "0.78rem" }}>08:00 – 22:00 hàng ngày</div>
            </div>
          </div>
        </div>

        <div className="row g-4 py-4">
          <div className="col-lg-4">
            <div className="d-flex align-items-center gap-2 mb-3">
              <ChristmasTreeIcon size={36} />
              <div>
                <h5 className="font-display fw-bold text-white mb-0">
                  CHRISTMAS BOOKSTORE 2026
                </h5>
                <small style={{ color: "var(--xmas-gold-light)", letterSpacing: "0.14em" }}>
                  MÓN QUÀ TRI THỨC MÙA GIÁNG SINH
                </small>
              </div>
            </div>
            <p className="small opacity-75 mb-0">
              Không gian mua sắm sách trực tuyến ấm áp và tinh tế, mang đến những
              tựa sách hay nhất làm quà tặng ý nghĩa cho gia đình, bạn bè và chính bạn
              trong mùa Giáng sinh 2026.
            </p>
          </div>

          <div className="col-6 col-lg-2">
            <h6 className="text-white fw-bold mb-3" style={{ color: "var(--xmas-gold-light)" }}>
              Khám phá
            </h6>
            <ul className="list-unstyled small d-flex flex-column gap-2">
              <li><Link to="/">Trang chủ</Link></li>
              <li><Link to="/books">Tất cả sách</Link></li>
              <li><Link to="/categories">Danh mục sách</Link></li>
              <li><Link to="/books?collection=bestseller">Sách bán chạy</Link></li>
              <li><Link to="/books?collection=christmas">Quà tặng Giáng sinh</Link></li>
            </ul>
          </div>

          <div className="col-6 col-lg-2">
            <h6 className="text-white fw-bold mb-3">Tài khoản</h6>
            <ul className="list-unstyled small d-flex flex-column gap-2">
              <li><Link to="/account">Thông tin cá nhân</Link></li>
              <li><Link to="/orders">Lịch sử đơn hàng</Link></li>
              <li><Link to="/cart">Giỏ hàng</Link></li>
              <li><Link to="/login">Đăng nhập</Link></li>
              <li><Link to="/admin/login">Khu vực quản trị</Link></li>
            </ul>
          </div>

          <div className="col-lg-4">
            <h6 className="text-white fw-bold mb-3">Liên hệ</h6>
            <ul className="list-unstyled small d-flex flex-column gap-2 opacity-75">
              <li className="d-flex align-items-start gap-2">
                <MapPin size={15} className="mt-1 flex-shrink-0" style={{ color: "var(--xmas-gold-light)" }} />
                <span>123 Đường Tri Thức, Quận 1, TP. Hồ Chí Minh</span>
              </li>
              <li className="d-flex align-items-center gap-2">
                <Phone size={15} style={{ color: "var(--xmas-gold-light)" }} />
                <span>1900 2026 (Hỗ trợ đặt sách & gói quà)</span>
              </li>
              <li className="d-flex align-items-center gap-2">
                <Mail size={15} style={{ color: "var(--xmas-gold-light)" }} />
                <span>lienhe@christmasbookstore2026.vn</span>
              </li>
            </ul>
          </div>
        </div>

        <div
          className="pt-3 border-top d-flex flex-wrap justify-content-between align-items-center gap-2 small opacity-75"
          style={{ borderColor: "rgba(231, 203, 131, 0.2)" }}
        >
          <span>© 2026 CHRISTMAS BOOKSTORE 2026. Bảo lưu mọi quyền.</span>
          <span>Thiết kế cho trải nghiệm đọc sách mùa Giáng sinh ấm áp ✦</span>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
