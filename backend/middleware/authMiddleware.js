const jwt = require("jsonwebtoken");
const { mapSqlError } = require("../config/database");

const JWT_SECRET = process.env.JWT_SECRET;

function getJwtSecret() {
  if (!JWT_SECRET || JWT_SECRET.length < 16) {
    throw new Error(
      "JWT_SECRET chưa được cấu hình an toàn trong backend/.env (tối thiểu 16 ký tự)."
    );
  }
  return JWT_SECRET;
}

function extractBearerToken(req) {
  const authHeader = req.headers.authorization || "";
  if (authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  return null;
}

function verifyToken(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Vui lòng đăng nhập để thực hiện thao tác này.",
    });
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    req.user = {
      maKhachHang: Number(decoded.maKhachHang),
      tenDangNhap: decoded.tenDangNhap,
      email: decoded.email,
      vaiTro: decoded.vaiTro,
    };
    return next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
      });
    }
    return res.status(401).json({
      success: false,
      message: "Token xác thực không hợp lệ.",
    });
  }
}

function optionalAuth(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    req.user = null;
    return next();
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    req.user = {
      maKhachHang: Number(decoded.maKhachHang),
      tenDangNhap: decoded.tenDangNhap,
      email: decoded.email,
      vaiTro: decoded.vaiTro,
    };
  } catch {
    req.user = null;
  }

  return next();
}

function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Vui lòng đăng nhập bằng tài khoản quản trị.",
    });
  }
  if (req.user.vaiTro !== "ADMIN") {
    return res.status(403).json({
      success: false,
      message: "Bạn không có quyền truy cập khu vực quản trị.",
    });
  }
  return next();
}

function requireCustomer(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Vui lòng đăng nhập để tiếp tục.",
    });
  }
  if (req.user.vaiTro !== "KHACHHANG") {
    return res.status(403).json({
      success: false,
      message: "Chức năng này chỉ dành cho tài khoản khách hàng.",
    });
  }
  return next();
}

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Không tìm thấy đường dẫn API: ${req.method} ${req.originalUrl}`,
  });
}

function errorHandler(err, req, res, _next) {
  console.error("[API ERROR]", err?.message || err);
  const { statusCode, message } = mapSqlError(err);
  res.status(statusCode).json({
    success: false,
    message,
  });
}

module.exports = {
  getJwtSecret,
  verifyToken,
  optionalAuth,
  requireAdmin,
  requireCustomer,
  notFoundHandler,
  errorHandler,
};
