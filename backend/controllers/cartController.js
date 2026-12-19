const { sql, getPool, getSchemaFeatures } = require("../config/database");
const { isValidSessionId, toPositiveInt } = require("../utils/validators");

function resolveCartOwner(req) {
  if (req.user) {
    if (req.user.vaiTro !== "KHACHHANG") {
      return { error: "Tài khoản quản trị không sử dụng giỏ hàng mua sắm.", statusCode: 403 };
    }
    return { maKhachHang: req.user.maKhachHang, maPhien: null };
  }

  const rawSession =
    req.headers["x-session-id"] || req.query.maPhien || req.body?.maPhien || "";
  const sessionId = String(rawSession).trim();

  if (!sessionId || !isValidSessionId(sessionId)) {
    return {
      error: "Thiếu hoặc sai định dạng mã phiên giỏ hàng (X-Session-Id).",
      statusCode: 400,
    };
  }

  return { maKhachHang: null, maPhien: sessionId };
}

async function fetchCartItems(pool, owner) {
  const features = await getSchemaFeatures();
  const giaGocCol = features.hasGiaGoc
    ? "S.GiaGoc"
    : "CAST(NULL AS DECIMAL(18,2)) AS GiaGoc";

  // Neu da co cot moi (da chay migration 001), SP tra ve day du thong tin ton kho.
  // Neu chua chay migration, truy van truc tiep van an toan va tra ve SoLuongTon + TrangThaiSach.
  const request = pool.request();
  let query;

  if (owner.maKhachHang) {
    request.input("MaKhachHang", sql.Int, owner.maKhachHang);
    query = `
      SELECT
        GH.MaChiTietGioHang,
        S.MaSach,
        S.TenSach,
        S.TacGia,
        S.HinhAnh,
        S.GiaBan,
        ${giaGocCol},
        S.SoLuongTon,
        S.TrangThai AS TrangThaiSach,
        DM.TenDanhMuc,
        GH.SoLuong,
        S.GiaBan * GH.SoLuong AS ThanhTien,
        GH.NgayThem
      FROM dbo.ChiTietGioHang AS GH
      INNER JOIN dbo.Sach AS S ON GH.MaSach = S.MaSach
      INNER JOIN dbo.DanhMuc AS DM ON S.MaDanhMuc = DM.MaDanhMuc
      WHERE GH.MaKhachHang = @MaKhachHang
      ORDER BY GH.NgayThem DESC
    `;
  } else {
    request.input("MaPhien", sql.VarChar(100), owner.maPhien);
    query = `
      SELECT
        GH.MaChiTietGioHang,
        S.MaSach,
        S.TenSach,
        S.TacGia,
        S.HinhAnh,
        S.GiaBan,
        ${giaGocCol},
        S.SoLuongTon,
        S.TrangThai AS TrangThaiSach,
        DM.TenDanhMuc,
        GH.SoLuong,
        S.GiaBan * GH.SoLuong AS ThanhTien,
        GH.NgayThem
      FROM dbo.ChiTietGioHang AS GH
      INNER JOIN dbo.Sach AS S ON GH.MaSach = S.MaSach
      INNER JOIN dbo.DanhMuc AS DM ON S.MaDanhMuc = DM.MaDanhMuc
      WHERE GH.MaPhien = @MaPhien
      ORDER BY GH.NgayThem DESC
    `;
  }

  const result = await request.query(query);

  const items = result.recordset.map((row) => {
    const giaBan = Number(row.GiaBan);
    const giaGoc = row.GiaGoc !== null ? Number(row.GiaGoc) : null;
    const soLuong = Number(row.SoLuong);
    const soLuongTon = Number(row.SoLuongTon);
    const trangThaiSach = Boolean(row.TrangThaiSach);

    return {
      maChiTietGioHang: row.MaChiTietGioHang,
      maSach: row.MaSach,
      tenSach: row.TenSach,
      tacGia: row.TacGia,
      hinhAnh: row.HinhAnh || "",
      tenDanhMuc: row.TenDanhMuc,
      giaBan,
      giaGoc,
      soLuong,
      soLuongTon,
      trangThaiSach,
      thanhTien: giaBan * soLuong,
      hopLe: trangThaiSach && soLuong <= soLuongTon && soLuongTon > 0,
    };
  });

  const totalQuantity = items.reduce((sum, item) => sum + item.soLuong, 0);
  const subtotal = items.reduce((sum, item) => sum + item.thanhTien, 0);
  const hasStockIssue = items.some((item) => !item.hopLe);

  return { items, totalQuantity, subtotal, total: subtotal, hasStockIssue };
}

async function getCart(req, res, next) {
  try {
    const owner = resolveCartOwner(req);
    if (owner.error) {
      return res.status(owner.statusCode).json({
        success: false,
        message: owner.error,
      });
    }

    const pool = await getPool();
    const cart = await fetchCartItems(pool, owner);
    return res.json({ success: true, ...cart });
  } catch (err) {
    return next(err);
  }
}

async function addCartItem(req, res, next) {
  try {
    const owner = resolveCartOwner(req);
    if (owner.error) {
      return res.status(owner.statusCode).json({
        success: false,
        message: owner.error,
      });
    }

    const maSach = toPositiveInt(req.body.maSach, null);
    const soLuong = toPositiveInt(req.body.soLuong ?? 1, null);

    if (!maSach || !soLuong) {
      return res.status(400).json({
        success: false,
        message: "Mã sách và số lượng phải là số nguyên dương.",
      });
    }

    const pool = await getPool();
    if (owner.maKhachHang) {
      await pool
        .request()
        .input("MaKhachHang", sql.Int, owner.maKhachHang)
        .input("MaSach", sql.Int, maSach)
        .input("SoLuong", sql.Int, soLuong)
        .execute("ThemVaoGioHangKhachHang");
    } else {
      await pool
        .request()
        .input("MaPhien", sql.VarChar(100), owner.maPhien)
        .input("MaSach", sql.Int, maSach)
        .input("SoLuong", sql.Int, soLuong)
        .execute("ThemVaoGioHangKhach");
    }

    const cart = await fetchCartItems(pool, owner);
    return res.status(201).json({
      success: true,
      message: "Đã thêm sách vào giỏ hàng.",
      ...cart,
    });
  } catch (err) {
    return next(err);
  }
}

async function updateCartItem(req, res, next) {
  try {
    const owner = resolveCartOwner(req);
    if (owner.error) {
      return res.status(owner.statusCode).json({
        success: false,
        message: owner.error,
      });
    }

    const maChiTietGioHang = toPositiveInt(req.params.cartItemId, null);
    const soLuong = toPositiveInt(req.body.soLuong, null);

    if (!maChiTietGioHang || !soLuong) {
      return res.status(400).json({
        success: false,
        message: "Mã dòng giỏ hàng và số lượng phải là số nguyên dương.",
      });
    }

    const pool = await getPool();
    await pool
      .request()
      .input("MaChiTietGioHang", sql.Int, maChiTietGioHang)
      .input("SoLuong", sql.Int, soLuong)
      .input("MaKhachHang", sql.Int, owner.maKhachHang)
      .input("MaPhien", sql.VarChar(100), owner.maPhien)
      .execute("CapNhatSoLuongGioHang");

    const cart = await fetchCartItems(pool, owner);
    return res.json({
      success: true,
      message: "Đã cập nhật số lượng.",
      ...cart,
    });
  } catch (err) {
    return next(err);
  }
}

async function removeCartItem(req, res, next) {
  try {
    const owner = resolveCartOwner(req);
    if (owner.error) {
      return res.status(owner.statusCode).json({
        success: false,
        message: owner.error,
      });
    }

    const maChiTietGioHang = toPositiveInt(req.params.cartItemId, null);
    if (!maChiTietGioHang) {
      return res.status(400).json({
        success: false,
        message: "Mã dòng giỏ hàng không hợp lệ.",
      });
    }

    const pool = await getPool();
    await pool
      .request()
      .input("MaChiTietGioHang", sql.Int, maChiTietGioHang)
      .input("MaKhachHang", sql.Int, owner.maKhachHang)
      .input("MaPhien", sql.VarChar(100), owner.maPhien)
      .execute("XoaSachKhoiGioHang");

    const cart = await fetchCartItems(pool, owner);
    return res.json({
      success: true,
      message: "Đã xóa sách khỏi giỏ hàng.",
      ...cart,
    });
  } catch (err) {
    return next(err);
  }
}

async function clearCart(req, res, next) {
  try {
    const owner = resolveCartOwner(req);
    if (owner.error) {
      return res.status(owner.statusCode).json({
        success: false,
        message: owner.error,
      });
    }

    const pool = await getPool();
    if (owner.maKhachHang) {
      await pool
        .request()
        .input("MaKhachHang", sql.Int, owner.maKhachHang)
        .query("DELETE FROM dbo.ChiTietGioHang WHERE MaKhachHang = @MaKhachHang");
    } else {
      await pool
        .request()
        .input("MaPhien", sql.VarChar(100), owner.maPhien)
        .query("DELETE FROM dbo.ChiTietGioHang WHERE MaPhien = @MaPhien");
    }

    return res.json({
      success: true,
      message: "Đã xóa toàn bộ giỏ hàng.",
      items: [],
      totalQuantity: 0,
      subtotal: 0,
      total: 0,
      hasStockIssue: false,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getCart,
  addCartItem,
  updateCartItem,
  removeCartItem,
  clearCart,
};
