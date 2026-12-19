const { sql, getPool, getSchemaFeatures } = require("../config/database");
const {
  VALID_ORDER_STATUSES,
  toPositiveInt,
  toNonNegativeNumber,
  sanitizeImageUrl,
} = require("../utils/validators");

async function getDashboardStats(_req, res, next) {
  try {
    const pool = await getPool();

    const [
      summaryRes,
      statusRes,
      monthlyRes,
      recentOrdersRes,
      lowStockRes,
      topBooksRes,
    ] = await Promise.all([
      pool.request().query(`
        SELECT
          (SELECT ISNULL(SUM(TongTien), 0) FROM dbo.DonHang WHERE TrangThai <> N'Da huy') AS TotalRevenue,
          (SELECT ISNULL(SUM(TongTien), 0) FROM dbo.DonHang WHERE TrangThai = N'Da giao') AS CompletedRevenue,
          (SELECT COUNT(*) FROM dbo.DonHang) AS TotalOrders,
          (SELECT COUNT(*) FROM dbo.DonHang WHERE TrangThai = N'Cho xac nhan') AS PendingOrders,
          (SELECT COUNT(*) FROM dbo.KhachHang WHERE VaiTro = 'KHACHHANG') AS TotalCustomers,
          (SELECT COUNT(*) FROM dbo.Sach WHERE TrangThai = 1) AS TotalActiveBooks,
          (SELECT COUNT(*) FROM dbo.Sach WHERE TrangThai = 1 AND SoLuongTon <= 10) AS LowStockCount,
          (SELECT COUNT(*) FROM dbo.DanhMuc WHERE TrangThai = 1) AS TotalCategories
      `),
      pool.request().query(`
        SELECT TrangThai, COUNT(*) AS SoLuong, ISNULL(SUM(TongTien), 0) AS TongTien
        FROM dbo.DonHang
        GROUP BY TrangThai
      `),
      pool.request().query(`
        SELECT
          FORMAT(NgayDat, 'yyyy-MM') AS Thang,
          COUNT(*) AS SoDon,
          ISNULL(SUM(CASE WHEN TrangThai <> N'Da huy' THEN TongTien ELSE 0 END), 0) AS DoanhThu
        FROM dbo.DonHang
        WHERE NgayDat >= DATEADD(MONTH, -5, DATEFROMPARTS(YEAR(SYSDATETIME()), MONTH(SYSDATETIME()), 1))
        GROUP BY FORMAT(NgayDat, 'yyyy-MM')
        ORDER BY Thang ASC
      `),
      pool.request().query(`
        SELECT TOP 8
          DH.MaDonHang,
          KH.HoTen AS HoTenKhachHang,
          DH.HoTenNguoiNhan,
          DH.NgayDat,
          DH.TongTien,
          DH.TrangThai
        FROM dbo.DonHang AS DH
        INNER JOIN dbo.KhachHang AS KH ON KH.MaKhachHang = DH.MaKhachHang
        ORDER BY DH.NgayDat DESC, DH.MaDonHang DESC
      `),
      pool.request().query(`
        SELECT TOP 8
          S.MaSach, S.TenSach, S.TacGia, S.SoLuongTon, S.GiaBan, DM.TenDanhMuc
        FROM dbo.Sach AS S
        INNER JOIN dbo.DanhMuc AS DM ON DM.MaDanhMuc = S.MaDanhMuc
        WHERE S.TrangThai = 1 AND S.SoLuongTon <= 15
        ORDER BY S.SoLuongTon ASC, S.MaSach ASC
      `),
      pool.request().query(`
        SELECT TOP 5
          S.MaSach,
          S.TenSach,
          S.TacGia,
          S.HinhAnh,
          SUM(CT.SoLuong) AS DaBan,
          SUM(CT.SoLuong * CT.DonGia) AS DoanhThu
        FROM dbo.ChiTietDonHang AS CT
        INNER JOIN dbo.DonHang AS DH ON DH.MaDonHang = CT.MaDonHang
        INNER JOIN dbo.Sach AS S ON S.MaSach = CT.MaSach
        WHERE DH.TrangThai <> N'Da huy'
        GROUP BY S.MaSach, S.TenSach, S.TacGia, S.HinhAnh
        ORDER BY DaBan DESC
      `),
    ]);

    const s = summaryRes.recordset[0];
    return res.json({
      success: true,
      summary: {
        totalRevenue: Number(s.TotalRevenue || 0),
        completedRevenue: Number(s.CompletedRevenue || 0),
        totalOrders: Number(s.TotalOrders || 0),
        pendingOrders: Number(s.PendingOrders || 0),
        totalCustomers: Number(s.TotalCustomers || 0),
        totalActiveBooks: Number(s.TotalActiveBooks || 0),
        lowStockCount: Number(s.LowStockCount || 0),
        totalCategories: Number(s.TotalCategories || 0),
      },
      ordersByStatus: statusRes.recordset.map((r) => ({
        trangThai: r.TrangThai,
        soLuong: Number(r.SoLuong),
        tongTien: Number(r.TongTien),
      })),
      monthlyRevenue: monthlyRes.recordset.map((r) => ({
        thang: r.Thang,
        soDon: Number(r.SoDon),
        doanhThu: Number(r.DoanhThu),
      })),
      recentOrders: recentOrdersRes.recordset.map((r) => ({
        maDonHang: r.MaDonHang,
        hoTenKhachHang: r.HoTenKhachHang,
        hoTenNguoiNhan: r.HoTenNguoiNhan,
        ngayDat: r.NgayDat,
        tongTien: Number(r.TongTien),
        trangThai: r.TrangThai,
      })),
      lowStockBooks: lowStockRes.recordset.map((r) => ({
        maSach: r.MaSach,
        tenSach: r.TenSach,
        tacGia: r.TacGia,
        soLuongTon: Number(r.SoLuongTon),
        giaBan: Number(r.GiaBan),
        tenDanhMuc: r.TenDanhMuc,
      })),
      topSellingBooks: topBooksRes.recordset.map((r) => ({
        maSach: r.MaSach,
        tenSach: r.TenSach,
        tacGia: r.TacGia,
        hinhAnh: r.HinhAnh || "",
        daBan: Number(r.DaBan),
        doanhThu: Number(r.DoanhThu),
      })),
    });
  } catch (err) {
    return next(err);
  }
}

/* ==================== BOOKS CRUD ==================== */
async function listBooks(req, res, next) {
  try {
    const keyword = req.query.keyword ? String(req.query.keyword).trim() : null;
    const categoryId = toPositiveInt(req.query.categoryId, null);
    const statusFilter = req.query.status; // "1" | "0" | undefined
    const stockFilter = String(req.query.stockFilter || "").trim().toLowerCase();
    const page = toPositiveInt(req.query.page, 1);
    const limit = Math.min(toPositiveInt(req.query.limit, 10), 100);

    const pool = await getPool();
    const features = await getSchemaFeatures();

    const result = await pool
      .request()
      .input("MaAdmin", sql.Int, req.user.maKhachHang)
      .input("TuKhoa", sql.NVarChar(200), keyword)
      .input("MaDanhMuc", sql.Int, categoryId)
      .execute("Admin_DanhSachSach");

    let rows = result.recordset.map((r) => ({
      maSach: r.MaSach,
      tenSach: r.TenSach,
      tacGia: r.TacGia,
      nhaXuatBan: r.NhaXuatBan || "",
      namXuatBan: r.NamXuatBan,
      giaBan: Number(r.GiaBan),
      giaGoc: features.hasGiaGoc && r.GiaGoc !== null && r.GiaGoc !== undefined ? Number(r.GiaGoc) : null,
      soLuongTon: Number(r.SoLuongTon),
      hinhAnh: r.HinhAnh || "",
      moTa: r.MoTa || "",
      maDanhMuc: r.MaDanhMuc,
      tenDanhMuc: r.TenDanhMuc,
      laNoiBat: features.hasLaNoiBat ? Boolean(r.LaNoiBat) : false,
      laSachGiangSinh: features.hasLaSachGiangSinh ? Boolean(r.LaSachGiangSinh) : false,
      trangThai: Boolean(r.TrangThai),
      ngayThem: r.NgayThem,
    }));

    if (statusFilter === "1" || statusFilter === "0") {
      const target = statusFilter === "1";
      rows = rows.filter((b) => b.trangThai === target);
    }

    if (stockFilter === "out") {
      rows = rows.filter((b) => b.soLuongTon === 0);
    } else if (stockFilter === "low") {
      rows = rows.filter((b) => b.soLuongTon > 0 && b.soLuongTon <= 10);
    } else if (stockFilter === "ok") {
      rows = rows.filter((b) => b.soLuongTon > 10);
    }

    const totalItems = rows.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / limit));
    const safePage = Math.min(page, totalPages);
    const paged = rows.slice((safePage - 1) * limit, safePage * limit);

    return res.json({
      success: true,
      books: paged,
      pagination: { page: safePage, limit, totalItems, totalPages },
      schemaFeatures: features,
    });
  } catch (err) {
    return next(err);
  }
}

async function createBook(req, res, next) {
  try {
    const tenSach = String(req.body.tenSach || "").trim();
    const tacGia = String(req.body.tacGia || "").trim();
    const nhaXuatBan = req.body.nhaXuatBan ? String(req.body.nhaXuatBan).trim() : null;
    const namXuatBan = req.body.namXuatBan ? Number(req.body.namXuatBan) : null;
    const giaBan = toNonNegativeNumber(req.body.giaBan, null);
    const giaGoc = toNonNegativeNumber(req.body.giaGoc, null);
    const soLuongTon = toNonNegativeNumber(req.body.soLuongTon ?? 0, null);
    const hinhAnh = sanitizeImageUrl(req.body.hinhAnh);
    const moTa = req.body.moTa ? String(req.body.moTa).trim() : null;
    const maDanhMuc = toPositiveInt(req.body.maDanhMuc, null);
    const laNoiBat = Boolean(req.body.laNoiBat);
    const laSachGiangSinh = Boolean(req.body.laSachGiangSinh);

    if (!tenSach || !tacGia || giaBan === null || soLuongTon === null || !maDanhMuc) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập đầy đủ tên sách, tác giả, giá bán, tồn kho và danh mục.",
      });
    }
    if (giaGoc !== null && giaGoc < giaBan) {
      return res.status(400).json({
        success: false,
        message: "Giá gốc phải lớn hơn hoặc bằng giá bán.",
      });
    }

    const pool = await getPool();
    const features = await getSchemaFeatures();

    const request = pool
      .request()
      .input("MaAdmin", sql.Int, req.user.maKhachHang)
      .input("TenSach", sql.NVarChar(200), tenSach)
      .input("TacGia", sql.NVarChar(150), tacGia)
      .input("NhaXuatBan", sql.NVarChar(150), nhaXuatBan)
      .input("NamXuatBan", sql.Int, namXuatBan)
      .input("GiaBan", sql.Decimal(18, 2), giaBan)
      .input("SoLuongTon", sql.Int, Math.floor(soLuongTon))
      .input("HinhAnh", sql.NVarChar(500), hinhAnh)
      .input("MoTa", sql.NVarChar(sql.MAX), moTa)
      .input("MaDanhMuc", sql.Int, maDanhMuc);

    if (features.hasGiaGoc) {
      request.input("GiaGoc", sql.Decimal(18, 2), giaGoc);
    }
    if (features.hasLaNoiBat) {
      request.input("LaNoiBat", sql.Bit, laNoiBat ? 1 : 0);
    }
    if (features.hasLaSachGiangSinh) {
      request.input("LaSachGiangSinh", sql.Bit, laSachGiangSinh ? 1 : 0);
    }

    const result = await request.execute("Admin_ThemSach");
    return res.status(201).json({
      success: true,
      message: "Thêm sách mới thành công.",
      maSach: result.recordset[0]?.MaSachMoi,
    });
  } catch (err) {
    return next(err);
  }
}

async function updateBook(req, res, next) {
  try {
    const maSach = toPositiveInt(req.params.id, null);
    if (!maSach) {
      return res.status(400).json({ success: false, message: "Mã sách không hợp lệ." });
    }

    const tenSach = String(req.body.tenSach || "").trim();
    const tacGia = String(req.body.tacGia || "").trim();
    const nhaXuatBan = req.body.nhaXuatBan ? String(req.body.nhaXuatBan).trim() : null;
    const namXuatBan = req.body.namXuatBan ? Number(req.body.namXuatBan) : null;
    const giaBan = toNonNegativeNumber(req.body.giaBan, null);
    const giaGoc = toNonNegativeNumber(req.body.giaGoc, null);
    const soLuongTon = toNonNegativeNumber(req.body.soLuongTon, null);
    const hinhAnh = sanitizeImageUrl(req.body.hinhAnh);
    const moTa = req.body.moTa ? String(req.body.moTa).trim() : null;
    const maDanhMuc = toPositiveInt(req.body.maDanhMuc, null);
    const trangThai = req.body.trangThai === undefined ? true : Boolean(req.body.trangThai);
    const laNoiBat = Boolean(req.body.laNoiBat);
    const laSachGiangSinh = Boolean(req.body.laSachGiangSinh);

    if (!tenSach || !tacGia || giaBan === null || soLuongTon === null || !maDanhMuc) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập đầy đủ thông tin sách bắt buộc.",
      });
    }
    if (giaGoc !== null && giaGoc < giaBan) {
      return res.status(400).json({
        success: false,
        message: "Giá gốc phải lớn hơn hoặc bằng giá bán.",
      });
    }

    const pool = await getPool();
    const features = await getSchemaFeatures();

    const request = pool
      .request()
      .input("MaAdmin", sql.Int, req.user.maKhachHang)
      .input("MaSach", sql.Int, maSach)
      .input("TenSach", sql.NVarChar(200), tenSach)
      .input("TacGia", sql.NVarChar(150), tacGia)
      .input("NhaXuatBan", sql.NVarChar(150), nhaXuatBan)
      .input("NamXuatBan", sql.Int, namXuatBan)
      .input("GiaBan", sql.Decimal(18, 2), giaBan)
      .input("SoLuongTon", sql.Int, Math.floor(soLuongTon))
      .input("HinhAnh", sql.NVarChar(500), hinhAnh)
      .input("MoTa", sql.NVarChar(sql.MAX), moTa)
      .input("MaDanhMuc", sql.Int, maDanhMuc)
      .input("TrangThai", sql.Bit, trangThai ? 1 : 0);

    if (features.hasGiaGoc) {
      request.input("GiaGoc", sql.Decimal(18, 2), giaGoc);
    }
    if (features.hasLaNoiBat) {
      request.input("LaNoiBat", sql.Bit, laNoiBat ? 1 : 0);
    }
    if (features.hasLaSachGiangSinh) {
      request.input("LaSachGiangSinh", sql.Bit, laSachGiangSinh ? 1 : 0);
    }

    await request.execute("Admin_CapNhatSach");
    return res.json({
      success: true,
      message: "Cập nhật sách thành công.",
    });
  } catch (err) {
    return next(err);
  }
}

async function softDeleteBook(req, res, next) {
  try {
    const maSach = toPositiveInt(req.params.id, null);
    if (!maSach) {
      return res.status(400).json({ success: false, message: "Mã sách không hợp lệ." });
    }

    const pool = await getPool();
    await pool
      .request()
      .input("MaAdmin", sql.Int, req.user.maKhachHang)
      .input("MaSach", sql.Int, maSach)
      .execute("Admin_XoaMemSach");

    return res.json({
      success: true,
      message: "Đã ngừng bán sách (ẩn khỏi cửa hàng).",
    });
  } catch (err) {
    return next(err);
  }
}

async function updateInventoryStock(req, res, next) {
  try {
    const maSach = toPositiveInt(req.params.id, null);
    const soLuongTon = toNonNegativeNumber(req.body.soLuongTon, null);

    if (!maSach || soLuongTon === null || !Number.isInteger(soLuongTon)) {
      return res.status(400).json({
        success: false,
        message: "Số lượng tồn kho phải là số nguyên không âm.",
      });
    }

    const pool = await getPool();
    const result = await pool
      .request()
      .input("MaSach", sql.Int, maSach)
      .input("SoLuongTon", sql.Int, soLuongTon)
      .query(`
        UPDATE dbo.Sach
        SET SoLuongTon = @SoLuongTon
        OUTPUT INSERTED.MaSach, INSERTED.SoLuongTon
        WHERE MaSach = @MaSach
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ success: false, message: "Không tìm thấy sách." });
    }

    return res.json({
      success: true,
      message: "Cập nhật tồn kho thành công.",
      maSach,
      soLuongTon,
    });
  } catch (err) {
    return next(err);
  }
}

/* ==================== CATEGORIES CRUD ==================== */
async function listCategories(req, res, next) {
  try {
    const pool = await getPool();
    const result = await pool
      .request()
      .input("MaAdmin", sql.Int, req.user.maKhachHang)
      .execute("Admin_DanhSachDanhMuc");

    const countRes = await pool.request().query(`
      SELECT MaDanhMuc,
             COUNT(*) AS TongSach,
             SUM(CASE WHEN TrangThai = 1 THEN 1 ELSE 0 END) AS SachHoatDong
      FROM dbo.Sach
      GROUP BY MaDanhMuc
    `);
    const countMap = new Map(
      countRes.recordset.map((r) => [
        r.MaDanhMuc,
        { tongSach: Number(r.TongSach), sachHoatDong: Number(r.SachHoatDong) },
      ])
    );

    return res.json({
      success: true,
      categories: result.recordset.map((r) => ({
        maDanhMuc: r.MaDanhMuc,
        tenDanhMuc: r.TenDanhMuc,
        moTa: r.MoTa || "",
        trangThai: Boolean(r.TrangThai),
        ngayTao: r.NgayTao,
        tongSach: countMap.get(r.MaDanhMuc)?.tongSach || 0,
        sachHoatDong: countMap.get(r.MaDanhMuc)?.sachHoatDong || 0,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

async function createCategory(req, res, next) {
  try {
    const tenDanhMuc = String(req.body.tenDanhMuc || "").trim();
    const moTa = req.body.moTa ? String(req.body.moTa).trim() : null;

    if (!tenDanhMuc) {
      return res.status(400).json({
        success: false,
        message: "Tên danh mục không được để trống.",
      });
    }

    const pool = await getPool();
    const result = await pool
      .request()
      .input("MaAdmin", sql.Int, req.user.maKhachHang)
      .input("TenDanhMuc", sql.NVarChar(100), tenDanhMuc)
      .input("MoTa", sql.NVarChar(500), moTa)
      .execute("Admin_ThemDanhMuc");

    return res.status(201).json({
      success: true,
      message: "Thêm danh mục thành công.",
      maDanhMuc: result.recordset[0]?.MaDanhMucMoi,
    });
  } catch (err) {
    return next(err);
  }
}

async function updateCategory(req, res, next) {
  try {
    const maDanhMuc = toPositiveInt(req.params.id, null);
    const tenDanhMuc = String(req.body.tenDanhMuc || "").trim();
    const moTa = req.body.moTa ? String(req.body.moTa).trim() : null;
    const trangThai = req.body.trangThai === undefined ? true : Boolean(req.body.trangThai);

    if (!maDanhMuc || !tenDanhMuc) {
      return res.status(400).json({
        success: false,
        message: "Mã danh mục và tên danh mục là bắt buộc.",
      });
    }

    const pool = await getPool();
    await pool
      .request()
      .input("MaAdmin", sql.Int, req.user.maKhachHang)
      .input("MaDanhMuc", sql.Int, maDanhMuc)
      .input("TenDanhMuc", sql.NVarChar(100), tenDanhMuc)
      .input("MoTa", sql.NVarChar(500), moTa)
      .input("TrangThai", sql.Bit, trangThai ? 1 : 0)
      .execute("Admin_CapNhatDanhMuc");

    return res.json({
      success: true,
      message: "Cập nhật danh mục thành công.",
    });
  } catch (err) {
    return next(err);
  }
}

async function softDeleteCategory(req, res, next) {
  try {
    const maDanhMuc = toPositiveInt(req.params.id, null);
    if (!maDanhMuc) {
      return res.status(400).json({ success: false, message: "Mã danh mục không hợp lệ." });
    }

    const pool = await getPool();
    await pool
      .request()
      .input("MaAdmin", sql.Int, req.user.maKhachHang)
      .input("MaDanhMuc", sql.Int, maDanhMuc)
      .execute("Admin_XoaMemDanhMuc");

    return res.json({
      success: true,
      message: "Đã ẩn danh mục thành công.",
    });
  } catch (err) {
    return next(err);
  }
}

/* ==================== ORDERS ==================== */
async function listOrders(req, res, next) {
  try {
    const status = req.query.status ? String(req.query.status).trim() : null;
    const keyword = req.query.keyword ? String(req.query.keyword).trim().toLowerCase() : "";
    const page = toPositiveInt(req.query.page, 1);
    const limit = Math.min(toPositiveInt(req.query.limit, 10), 100);

    if (status && !VALID_ORDER_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Bộ lọc trạng thái đơn hàng không hợp lệ.",
      });
    }

    const pool = await getPool();
    const result = await pool
      .request()
      .input("MaAdmin", sql.Int, req.user.maKhachHang)
      .input("TrangThai", sql.NVarChar(30), status || null)
      .execute("Admin_XemDanhSachDonHang");

    let rows = result.recordset.map((r) => ({
      maDonHang: r.MaDonHang,
      maKhachHang: r.MaKhachHang,
      hoTenKhachHang: r.HoTenKhachHang,
      hoTenNguoiNhan: r.HoTenNguoiNhan,
      soDienThoaiNhan: r.SoDienThoaiNhan,
      diaChiNhan: r.DiaChiNhan,
      ngayDat: r.NgayDat,
      tongTien: Number(r.TongTien),
      trangThai: r.TrangThai,
      ghiChu: r.GhiChu || "",
    }));

    if (keyword) {
      rows = rows.filter(
        (o) =>
          String(o.maDonHang).includes(keyword) ||
          o.hoTenKhachHang.toLowerCase().includes(keyword) ||
          o.hoTenNguoiNhan.toLowerCase().includes(keyword) ||
          o.soDienThoaiNhan.toLowerCase().includes(keyword)
      );
    }

    const totalItems = rows.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / limit));
    const safePage = Math.min(page, totalPages);
    const paged = rows.slice((safePage - 1) * limit, safePage * limit);

    return res.json({
      success: true,
      orders: paged,
      pagination: { page: safePage, limit, totalItems, totalPages },
    });
  } catch (err) {
    return next(err);
  }
}

async function getOrderDetailAdmin(req, res, next) {
  try {
    const maDonHang = toPositiveInt(req.params.id, null);
    if (!maDonHang) {
      return res.status(400).json({ success: false, message: "Mã đơn hàng không hợp lệ." });
    }

    const pool = await getPool();
    const headerRes = await pool
      .request()
      .input("MaDonHang", sql.Int, maDonHang)
      .query(`
        SELECT
          DH.MaDonHang, DH.MaKhachHang, KH.HoTen AS HoTenKhachHang,
          KH.Email AS EmailKhachHang, DH.HoTenNguoiNhan,
          DH.SoDienThoaiNhan, DH.DiaChiNhan, DH.NgayDat,
          DH.TongTien, DH.TrangThai, DH.GhiChu
        FROM dbo.DonHang AS DH
        INNER JOIN dbo.KhachHang AS KH ON KH.MaKhachHang = DH.MaKhachHang
        WHERE DH.MaDonHang = @MaDonHang
      `);

    if (headerRes.recordset.length === 0) {
      return res.status(404).json({ success: false, message: "Không tìm thấy đơn hàng." });
    }

    const itemsRes = await pool
      .request()
      .input("MaDonHang", sql.Int, maDonHang)
      .query(`
        SELECT
          CT.MaSach, S.TenSach, S.TacGia, S.HinhAnh,
          CT.SoLuong, CT.DonGia, CT.SoLuong * CT.DonGia AS ThanhTien
        FROM dbo.ChiTietDonHang AS CT
        INNER JOIN dbo.Sach AS S ON S.MaSach = CT.MaSach
        WHERE CT.MaDonHang = @MaDonHang
        ORDER BY CT.MaChiTietDonHang ASC
      `);

    const h = headerRes.recordset[0];
    return res.json({
      success: true,
      order: {
        maDonHang: h.MaDonHang,
        maKhachHang: h.MaKhachHang,
        hoTenKhachHang: h.HoTenKhachHang,
        emailKhachHang: h.EmailKhachHang,
        hoTenNguoiNhan: h.HoTenNguoiNhan,
        soDienThoaiNhan: h.SoDienThoaiNhan,
        diaChiNhan: h.DiaChiNhan,
        ngayDat: h.NgayDat,
        tongTien: Number(h.TongTien),
        trangThai: h.TrangThai,
        ghiChu: h.GhiChu || "",
      },
      items: itemsRes.recordset.map((i) => ({
        maSach: i.MaSach,
        tenSach: i.TenSach,
        tacGia: i.TacGia,
        hinhAnh: i.HinhAnh || "",
        soLuong: Number(i.SoLuong),
        donGia: Number(i.DonGia),
        thanhTien: Number(i.ThanhTien),
      })),
    });
  } catch (err) {
    return next(err);
  }
}

async function updateOrderStatus(req, res, next) {
  try {
    const maDonHang = toPositiveInt(req.params.id, null);
    const trangThaiMoi = String(req.body.trangThaiMoi || "").trim();

    if (!maDonHang || !trangThaiMoi) {
      return res.status(400).json({
        success: false,
        message: "Thiếu mã đơn hàng hoặc trạng thái mới.",
      });
    }

    const pool = await getPool();
    await pool
      .request()
      .input("MaAdmin", sql.Int, req.user.maKhachHang)
      .input("MaDonHang", sql.Int, maDonHang)
      .input("TrangThaiMoi", sql.NVarChar(30), trangThaiMoi)
      .execute("Admin_CapNhatTrangThaiDonHang");

    return res.json({
      success: true,
      message: "Cập nhật trạng thái đơn hàng thành công.",
    });
  } catch (err) {
    return next(err);
  }
}

/* ==================== CUSTOMERS ==================== */
async function listCustomers(req, res, next) {
  try {
    const keyword = req.query.keyword ? String(req.query.keyword).trim() : "";
    const statusFilter = req.query.status;
    const page = toPositiveInt(req.query.page, 1);
    const limit = Math.min(toPositiveInt(req.query.limit, 10), 100);

    const pool = await getPool();
    const request = pool.request();
    const conditions = ["1 = 1"];

    if (keyword) {
      request.input("TuKhoa", sql.NVarChar(200), keyword);
      conditions.push(`(
        KH.HoTen LIKE N'%' + @TuKhoa + N'%'
        OR KH.Email LIKE '%' + @TuKhoa + '%'
        OR KH.TenDangNhap LIKE '%' + @TuKhoa + '%'
        OR ISNULL(KH.SoDienThoai, '') LIKE '%' + @TuKhoa + '%'
      )`);
    }

    if (statusFilter === "1" || statusFilter === "0") {
      request.input("TrangThai", sql.Bit, statusFilter === "1" ? 1 : 0);
      conditions.push("KH.TrangThai = @TrangThai");
    }

    const result = await request.query(`
      SELECT
        KH.MaKhachHang, KH.TenDangNhap, KH.HoTen, KH.Email,
        KH.SoDienThoai, KH.DiaChi, KH.VaiTro, KH.TrangThai, KH.NgayTao,
        COUNT(DH.MaDonHang) AS SoDonHang,
        ISNULL(SUM(CASE WHEN DH.TrangThai <> N'Da huy' THEN DH.TongTien ELSE 0 END), 0) AS TongChiTieu
      FROM dbo.KhachHang AS KH
      LEFT JOIN dbo.DonHang AS DH ON DH.MaKhachHang = KH.MaKhachHang
      WHERE ${conditions.join(" AND ")}
      GROUP BY
        KH.MaKhachHang, KH.TenDangNhap, KH.HoTen, KH.Email,
        KH.SoDienThoai, KH.DiaChi, KH.VaiTro, KH.TrangThai, KH.NgayTao
      ORDER BY KH.MaKhachHang DESC
    `);

    const rows = result.recordset.map((r) => ({
      maKhachHang: r.MaKhachHang,
      tenDangNhap: r.TenDangNhap,
      hoTen: r.HoTen,
      email: r.Email,
      soDienThoai: r.SoDienThoai || "",
      diaChi: r.DiaChi || "",
      vaiTro: r.VaiTro,
      trangThai: Boolean(r.TrangThai),
      ngayTao: r.NgayTao,
      soDonHang: Number(r.SoDonHang),
      tongChiTieu: Number(r.TongChiTieu),
    }));

    const totalItems = rows.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / limit));
    const safePage = Math.min(page, totalPages);
    const paged = rows.slice((safePage - 1) * limit, safePage * limit);

    return res.json({
      success: true,
      customers: paged,
      pagination: { page: safePage, limit, totalItems, totalPages },
    });
  } catch (err) {
    return next(err);
  }
}

async function toggleCustomerStatus(req, res, next) {
  try {
    const maKhachHang = toPositiveInt(req.params.id, null);
    const trangThai = Boolean(req.body.trangThai);

    if (!maKhachHang) {
      return res.status(400).json({ success: false, message: "Mã khách hàng không hợp lệ." });
    }
    if (maKhachHang === req.user.maKhachHang) {
      return res.status(400).json({
        success: false,
        message: "Không thể tự khóa tài khoản quản trị đang đăng nhập.",
      });
    }

    const pool = await getPool();
    const result = await pool
      .request()
      .input("MaKhachHang", sql.Int, maKhachHang)
      .input("TrangThai", sql.Bit, trangThai ? 1 : 0)
      .query(`
        UPDATE dbo.KhachHang
        SET TrangThai = @TrangThai
        OUTPUT INSERTED.MaKhachHang, INSERTED.TrangThai, INSERTED.VaiTro
        WHERE MaKhachHang = @MaKhachHang
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ success: false, message: "Không tìm thấy tài khoản." });
    }

    return res.json({
      success: true,
      message: trangThai ? "Đã mở khóa tài khoản." : "Đã khóa tài khoản.",
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDashboardStats,
  listBooks,
  createBook,
  updateBook,
  softDeleteBook,
  updateInventoryStock,
  listCategories,
  createCategory,
  updateCategory,
  softDeleteCategory,
  listOrders,
  getOrderDetailAdmin,
  updateOrderStatus,
  listCustomers,
  toggleCustomerStatus,
};
