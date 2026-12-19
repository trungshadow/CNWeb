const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { sql, getPool } = require("../config/database");
const { getJwtSecret } = require("../middleware/authMiddleware");
const {
  isValidEmail,
  isValidUsername,
  isValidPhone,
  isValidSessionId,
  isBcryptHash,
} = require("../utils/validators");

function signToken(user) {
  return jwt.sign(
    {
      maKhachHang: user.MaKhachHang,
      tenDangNhap: user.TenDangNhap,
      email: user.Email,
      vaiTro: user.VaiTro,
    },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
}

function formatUser(row) {
  return {
    maKhachHang: row.MaKhachHang,
    tenDangNhap: row.TenDangNhap,
    hoTen: row.HoTen,
    email: row.Email,
    soDienThoai: row.SoDienThoai || "",
    diaChi: row.DiaChi || "",
    vaiTro: row.VaiTro,
    trangThai: Boolean(row.TrangThai),
    ngayTao: row.NgayTao,
  };
}

async function tryMergeGuestCart(pool, sessionId, maKhachHang) {
  if (!sessionId || !isValidSessionId(sessionId)) {
    return { merged: false };
  }

  try {
    await pool
      .request()
      .input("MaPhien", sql.VarChar(100), sessionId.trim())
      .input("MaKhachHang", sql.Int, maKhachHang)
      .execute("ChuyenGioHangSauDangNhap");
    return { merged: true };
  } catch (err) {
    // Khong chan dang nhap neu gio khach bi vuot ton kho; tra ve canh bao de hien thi cho nguoi dung.
    return {
      merged: false,
      warning:
        err?.number === 50103
          ? "Không thể gộp giỏ hàng khách do một số sách vượt tồn kho hoặc đã ngừng bán."
          : null,
    };
  }
}

async function register(req, res, next) {
  try {
    const hoTen = String(req.body.hoTen || "").trim();
    const tenDangNhap = String(req.body.tenDangNhap || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const matKhau = String(req.body.matKhau || "");
    const soDienThoai = req.body.soDienThoai
      ? String(req.body.soDienThoai).trim()
      : null;
    const diaChi = req.body.diaChi ? String(req.body.diaChi).trim() : null;
    const maPhien = req.body.maPhien || req.headers["x-session-id"] || null;

    if (!hoTen || hoTen.length < 2) {
      return res.status(400).json({
        success: false,
        message: "Họ và tên phải có ít nhất 2 ký tự.",
      });
    }
    if (!isValidUsername(tenDangNhap)) {
      return res.status(400).json({
        success: false,
        message:
          "Tên đăng nhập gồm 3–50 ký tự, chỉ chứa chữ cái, số, dấu chấm, gạch dưới hoặc gạch ngang.",
      });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: "Địa chỉ email không hợp lệ.",
      });
    }
    if (matKhau.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu phải có ít nhất 6 ký tự.",
      });
    }
    if (soDienThoai && !isValidPhone(soDienThoai)) {
      return res.status(400).json({
        success: false,
        message: "Số điện thoại không hợp lệ.",
      });
    }

    const pool = await getPool();

    const existing = await pool
      .request()
      .input("Email", sql.VarChar(100), email)
      .input("TenDangNhap", sql.VarChar(50), tenDangNhap)
      .query(`
        SELECT MaKhachHang, Email, TenDangNhap
        FROM dbo.KhachHang
        WHERE LOWER(Email) = @Email OR LOWER(TenDangNhap) = LOWER(@TenDangNhap)
      `);

    if (existing.recordset.length > 0) {
      const dup = existing.recordset[0];
      const msg =
        dup.Email.toLowerCase() === email
          ? "Email này đã được đăng ký."
          : "Tên đăng nhập này đã được sử dụng.";
      return res.status(409).json({ success: false, message: msg });
    }

    const hashedPassword = await bcrypt.hash(matKhau, 10);

    const inserted = await pool
      .request()
      .input("TenDangNhap", sql.VarChar(50), tenDangNhap)
      .input("MatKhau", sql.VarChar(255), hashedPassword)
      .input("HoTen", sql.NVarChar(100), hoTen)
      .input("Email", sql.VarChar(100), email)
      .input("SoDienThoai", sql.VarChar(15), soDienThoai)
      .input("DiaChi", sql.NVarChar(255), diaChi)
      .query(`
        INSERT INTO dbo.KhachHang
          (TenDangNhap, MatKhau, HoTen, Email, SoDienThoai, DiaChi, VaiTro, TrangThai)
        OUTPUT
          INSERTED.MaKhachHang, INSERTED.TenDangNhap, INSERTED.HoTen,
          INSERTED.Email, INSERTED.SoDienThoai, INSERTED.DiaChi,
          INSERTED.VaiTro, INSERTED.TrangThai, INSERTED.NgayTao
        VALUES
          (@TenDangNhap, @MatKhau, @HoTen, @Email, @SoDienThoai, @DiaChi, 'KHACHHANG', 1)
      `);

    const userRow = inserted.recordset[0];
    const cartMerge = await tryMergeGuestCart(pool, maPhien, userRow.MaKhachHang);
    const token = signToken(userRow);

    return res.status(201).json({
      success: true,
      message: "Đăng ký tài khoản thành công.",
      token,
      user: formatUser(userRow),
      cartMerge,
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const identifier = String(
      req.body.identifier || req.body.email || req.body.tenDangNhap || ""
    ).trim();
    const matKhau = String(req.body.matKhau || req.body.password || "");
    const maPhien = req.body.maPhien || req.headers["x-session-id"] || null;

    if (!identifier || !matKhau) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập email/tên đăng nhập và mật khẩu.",
      });
    }

    const pool = await getPool();
    const result = await pool
      .request()
      .input("Identifier", sql.VarChar(100), identifier.toLowerCase())
      .query(`
        SELECT
          MaKhachHang, TenDangNhap, MatKhau, HoTen, Email,
          SoDienThoai, DiaChi, VaiTro, TrangThai, NgayTao
        FROM dbo.KhachHang
        WHERE LOWER(Email) = @Identifier OR LOWER(TenDangNhap) = @Identifier
      `);

    if (result.recordset.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Email/tên đăng nhập hoặc mật khẩu không chính xác.",
      });
    }

    const userRow = result.recordset[0];

    if (!userRow.TrangThai) {
      return res.status(403).json({
        success: false,
        message: "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên.",
      });
    }

    // Chi chap nhan xac thuc bcrypt hop le; khong cho phep so sanh plaintext.
    if (!isBcryptHash(userRow.MatKhau)) {
      return res.status(403).json({
        success: false,
        message:
          "Tài khoản này chưa được chuyển đổi mật khẩu sang mã hóa bcrypt. Vui lòng cập nhật hash bcrypt trong SQL Server trước khi đăng nhập.",
      });
    }

    const isMatch = await bcrypt.compare(matKhau, userRow.MatKhau);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Email/tên đăng nhập hoặc mật khẩu không chính xác.",
      });
    }

    let cartMerge = { merged: false };
    // Stored procedure ChuyenGioHangSauDangNhap chi cho phep VaiTro = 'KHACHHANG'.
    if (userRow.VaiTro === "KHACHHANG" && maPhien) {
      cartMerge = await tryMergeGuestCart(pool, maPhien, userRow.MaKhachHang);
    }

    const token = signToken(userRow);

    return res.json({
      success: true,
      message: "Đăng nhập thành công.",
      token,
      user: formatUser(userRow),
      cartMerge,
    });
  } catch (err) {
    return next(err);
  }
}

async function getMe(req, res, next) {
  try {
    const pool = await getPool();
    const result = await pool
      .request()
      .input("MaKhachHang", sql.Int, req.user.maKhachHang)
      .query(`
        SELECT
          MaKhachHang, TenDangNhap, HoTen, Email,
          SoDienThoai, DiaChi, VaiTro, TrangThai, NgayTao
        FROM dbo.KhachHang
        WHERE MaKhachHang = @MaKhachHang
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy thông tin tài khoản.",
      });
    }

    return res.json({
      success: true,
      user: formatUser(result.recordset[0]),
    });
  } catch (err) {
    return next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const hoTen = String(req.body.hoTen || "").trim();
    const soDienThoai = req.body.soDienThoai
      ? String(req.body.soDienThoai).trim()
      : null;
    const diaChi = req.body.diaChi ? String(req.body.diaChi).trim() : null;

    if (!hoTen || hoTen.length < 2) {
      return res.status(400).json({
        success: false,
        message: "Họ và tên phải có ít nhất 2 ký tự.",
      });
    }
    if (soDienThoai && !isValidPhone(soDienThoai)) {
      return res.status(400).json({
        success: false,
        message: "Số điện thoại không hợp lệ.",
      });
    }

    const pool = await getPool();
    const result = await pool
      .request()
      .input("MaKhachHang", sql.Int, req.user.maKhachHang)
      .input("HoTen", sql.NVarChar(100), hoTen)
      .input("SoDienThoai", sql.VarChar(15), soDienThoai)
      .input("DiaChi", sql.NVarChar(255), diaChi)
      .query(`
        UPDATE dbo.KhachHang
        SET HoTen = @HoTen,
            SoDienThoai = @SoDienThoai,
            DiaChi = @DiaChi
        OUTPUT
          INSERTED.MaKhachHang, INSERTED.TenDangNhap, INSERTED.HoTen,
          INSERTED.Email, INSERTED.SoDienThoai, INSERTED.DiaChi,
          INSERTED.VaiTro, INSERTED.TrangThai, INSERTED.NgayTao
        WHERE MaKhachHang = @MaKhachHang AND TrangThai = 1
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy tài khoản hợp lệ.",
      });
    }

    return res.json({
      success: true,
      message: "Cập nhật thông tin tài khoản thành công.",
      user: formatUser(result.recordset[0]),
    });
  } catch (err) {
    return next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const matKhauCu = String(req.body.matKhauCu || "");
    const matKhauMoi = String(req.body.matKhauMoi || "");

    if (!matKhauCu || matKhauMoi.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập mật khẩu hiện tại và mật khẩu mới ít nhất 6 ký tự.",
      });
    }

    const pool = await getPool();
    const result = await pool
      .request()
      .input("MaKhachHang", sql.Int, req.user.maKhachHang)
      .query(`
        SELECT MatKhau FROM dbo.KhachHang
        WHERE MaKhachHang = @MaKhachHang AND TrangThai = 1
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy tài khoản.",
      });
    }

    const currentHash = result.recordset[0].MatKhau;
    if (!isBcryptHash(currentHash) || !(await bcrypt.compare(matKhauCu, currentHash))) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu hiện tại không chính xác.",
      });
    }

    const newHash = await bcrypt.hash(matKhauMoi, 10);
    await pool
      .request()
      .input("MaKhachHang", sql.Int, req.user.maKhachHang)
      .input("MatKhau", sql.VarChar(255), newHash)
      .query(`
        UPDATE dbo.KhachHang SET MatKhau = @MatKhau
        WHERE MaKhachHang = @MaKhachHang
      `);

    return res.json({
      success: true,
      message: "Đổi mật khẩu thành công.",
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
};
