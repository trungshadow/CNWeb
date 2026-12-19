
const { sql, getPool, getSchemaFeatures } = require("../config/database");

const {
  VALID_ORDER_STATUSES,
  toPositiveInt,
  toNonNegativeNumber,
  sanitizeImageUrl,
} = require("../utils/validators");

function validationError(res, message) {
  return res.status(400).json({
    success: false,
    message,
  });
}

// ==================== DASHBOARD ====================

async function getDashboardStats(req, res, next) {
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
          (SELECT ISNULL(SUM(TongTien),0)
           FROM dbo.DonHang WHERE TrangThai <> N'Da huy') AS TotalRevenue,

          (SELECT ISNULL(SUM(TongTien),0)
           FROM dbo.DonHang WHERE TrangThai = N'Da giao') AS CompletedRevenue,

          (SELECT COUNT(*) FROM dbo.DonHang) AS TotalOrders,

          (SELECT COUNT(*) FROM dbo.DonHang
           WHERE TrangThai = N'Cho xac nhan') AS PendingOrders,

          (SELECT COUNT(*) FROM dbo.KhachHang
           WHERE VaiTro = 'KHACHHANG') AS TotalCustomers,

          (SELECT COUNT(*) FROM dbo.Sach
           WHERE TrangThai = 1) AS TotalActiveBooks,

          (SELECT COUNT(*) FROM dbo.Sach
           WHERE TrangThai = 1 AND SoLuongTon <= 10) AS LowStockCount,

          (SELECT COUNT(*) FROM dbo.DanhMuc
           WHERE TrangThai = 1) AS TotalCategories
      `),

      pool.request().query(`
        SELECT
          TrangThai,
          COUNT(*) AS SoLuong,
          ISNULL(SUM(TongTien),0) AS TongTien
        FROM dbo.DonHang
        GROUP BY TrangThai
      `),

      pool.request().query(`
        SELECT
          FORMAT(NgayDat,'yyyy-MM') AS Thang,
          COUNT(*) AS SoDon,
          ISNULL(SUM(
            CASE
              WHEN TrangThai <> N'Da huy' THEN TongTien
              ELSE 0
            END
          ),0) AS DoanhThu
        FROM dbo.DonHang
        WHERE NgayDat >= DATEADD(
          MONTH,-5,
          DATEFROMPARTS(
            YEAR(SYSDATETIME()),
            MONTH(SYSDATETIME()),
            1
          )
        )
        GROUP BY FORMAT(NgayDat,'yyyy-MM')
        ORDER BY Thang
      `),

      pool.request().query(`
        SELECT TOP 8
          DH.MaDonHang,
          KH.HoTen AS HoTenKhachHang,
          DH.HoTenNguoiNhan,
          DH.NgayDat,
          DH.TongTien,
          DH.TrangThai
        FROM dbo.DonHang DH
        LEFT JOIN dbo.KhachHang KH
          ON KH.MaKhachHang = DH.MaKhachHang
        ORDER BY DH.NgayDat DESC
      `),

      pool.request().query(`
        SELECT TOP 8
          S.MaSach,
          S.TenSach,
          S.TacGia,
          S.SoLuongTon,
          S.GiaBan,
          DM.TenDanhMuc
        FROM dbo.Sach S
        LEFT JOIN dbo.DanhMuc DM
          ON DM.MaDanhMuc = S.MaDanhMuc
        WHERE S.TrangThai = 1
          AND S.SoLuongTon <= 15
        ORDER BY S.SoLuongTon ASC
      `),

      pool.request().query(`
        SELECT TOP 5
          S.MaSach,
          S.TenSach,
          S.TacGia,
          S.HinhAnh,
          SUM(CT.SoLuong) AS DaBan,
          SUM(CT.SoLuong * CT.DonGia) AS DoanhThu
        FROM dbo.ChiTietDonHang CT
        INNER JOIN dbo.DonHang DH
          ON DH.MaDonHang = CT.MaDonHang
        INNER JOIN dbo.Sach S
          ON S.MaSach = CT.MaSach
        WHERE DH.TrangThai <> N'Da huy'
        GROUP BY
          S.MaSach,
          S.TenSach,
          S.TacGia,
          S.HinhAnh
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

      ordersByStatus: statusRes.recordset.map(r => ({
        trangThai: r.TrangThai,
        soLuong: Number(r.SoLuong),
        tongTien: Number(r.TongTien),
      })),

      monthlyRevenue: monthlyRes.recordset.map(r => ({
        thang: r.Thang,
        soDon: Number(r.SoDon),
        doanhThu: Number(r.DoanhThu),
      })),

      recentOrders: recentOrdersRes.recordset.map(r => ({
        maDonHang: r.MaDonHang,
        hoTenKhachHang: r.HoTenKhachHang || "",
        hoTenNguoiNhan: r.HoTenNguoiNhan,
        ngayDat: r.NgayDat,
        tongTien: Number(r.TongTien),
        trangThai: r.TrangThai,
      })),

      lowStockBooks: lowStockRes.recordset.map(r => ({
        maSach: r.MaSach,
        tenSach: r.TenSach,
        tacGia: r.TacGia,
        soLuongTon: Number(r.SoLuongTon),
        giaBan: Number(r.GiaBan),
        tenDanhMuc: r.TenDanhMuc || "",
      })),

      topSellingBooks: topBooksRes.recordset.map(r => ({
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

// ==================== BOOKS ====================

async function listBooks(req, res, next) {
  try {
    const keyword = String(req.query.keyword || "").trim();
    const categoryId = toPositiveInt(req.query.categoryId, null);
    const status = req.query.status;
    const stockFilter = String(req.query.stockFilter || "").trim();

    const page = toPositiveInt(req.query.page, 1);
    const limit = Math.min(
      toPositiveInt(req.query.limit, 10),
      100
    );

    const pool = await getPool();
    const features = await getSchemaFeatures();

    const request = pool.request();
    const conditions = ["1=1"];

    if (keyword) {
      request.input("TuKhoa", sql.NVarChar(200), keyword);

      conditions.push(`
        (
          S.TenSach LIKE N'%' + @TuKhoa + N'%'
          OR S.TacGia LIKE N'%' + @TuKhoa + N'%'
          OR S.NhaXuatBan LIKE N'%' + @TuKhoa + N'%'
        )
      `);
    }

    if (categoryId) {
      request.input("MaDanhMuc", sql.Int, categoryId);
      conditions.push("S.MaDanhMuc = @MaDanhMuc");
    }

    if (status === "1" || status === "0") {
      request.input("TrangThai", sql.Bit, Number(status));
      conditions.push("S.TrangThai = @TrangThai");
    }

    if (stockFilter === "out") {
      conditions.push("S.SoLuongTon = 0");
    } else if (stockFilter === "low") {
      conditions.push("S.SoLuongTon BETWEEN 1 AND 10");
    } else if (stockFilter === "ok") {
      conditions.push("S.SoLuongTon > 10");
    }

    const giaGoc = features.hasGiaGoc
      ? "S.GiaGoc"
      : "CAST(NULL AS DECIMAL(18,2))";

    const noiBat = features.hasLaNoiBat
      ? "S.LaNoiBat"
      : "CAST(0 AS BIT)";

    const giangSinh = features.hasLaSachGiangSinh
      ? "S.LaSachGiangSinh"
      : "CAST(0 AS BIT)";

    const result = await request.query(`
      SELECT
        S.MaSach,
        S.TenSach,
        S.TacGia,
        S.NhaXuatBan,
        S.NamXuatBan,
        S.GiaBan,
        ${giaGoc} AS GiaGoc,
        S.SoLuongTon,
        S.HinhAnh,
        S.MoTa,
        S.MaDanhMuc,
        DM.TenDanhMuc,
        ${noiBat} AS LaNoiBat,
        ${giangSinh} AS LaSachGiangSinh,
        S.TrangThai,
        S.NgayThem
      FROM dbo.Sach S
      LEFT JOIN dbo.DanhMuc DM
        ON DM.MaDanhMuc = S.MaDanhMuc
      WHERE ${conditions.join(" AND ")}
      ORDER BY S.MaSach DESC
    `);

    const rows = result.recordset.map(r => ({
      maSach: r.MaSach,
      tenSach: r.TenSach,
      tacGia: r.TacGia,
      nhaXuatBan: r.NhaXuatBan || "",
      namXuatBan: r.NamXuatBan,
      giaBan: Number(r.GiaBan),
      giaGoc: r.GiaGoc == null ? null : Number(r.GiaGoc),
      soLuongTon: Number(r.SoLuongTon),
      hinhAnh: r.HinhAnh || "",
      moTa: r.MoTa || "",
      maDanhMuc: r.MaDanhMuc,
      tenDanhMuc: r.TenDanhMuc || "",
      laNoiBat: Boolean(r.LaNoiBat),
      laSachGiangSinh: Boolean(r.LaSachGiangSinh),
      trangThai: Boolean(r.TrangThai),
      ngayThem: r.NgayThem,
    }));

    const totalItems = rows.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / limit));
    const safePage = Math.min(page, totalPages);

    return res.json({
      success: true,
      books: rows.slice(
        (safePage - 1) * limit,
        safePage * limit
      ),
      pagination: {
        page: safePage,
        limit,
        totalItems,
        totalPages,
      },
      schemaFeatures: features,
    });

  } catch (err) {
    return next(err);
  }
}

// Đọc và kiểm tra dữ liệu sách gửi từ React

function readBookInput(body) {
  const tenSach = String(body.tenSach || "").trim();
  const tacGia = String(body.tacGia || "").trim();

  const giaBan = toNonNegativeNumber(body.giaBan, null);
  const soLuongTon = toNonNegativeNumber(body.soLuongTon, null);
  const maDanhMuc = toPositiveInt(body.maDanhMuc, null);

  const namXuatBan =
    body.namXuatBan === "" || body.namXuatBan == null
      ? null
      : Number(body.namXuatBan);

  if (!tenSach) return { error: "Tên sách không được để trống." };
  if (!tacGia) return { error: "Tên tác giả không được để trống." };

  if (giaBan === null) {
    return { error: "Giá bán không hợp lệ." };
  }

  if (
    soLuongTon === null ||
    !Number.isInteger(soLuongTon)
  ) {
    return { error: "Số lượng tồn phải là số nguyên không âm." };
  }

  if (!maDanhMuc) {
    return { error: "Danh mục sách không hợp lệ." };
  }

  if (
    namXuatBan !== null &&
    (!Number.isInteger(namXuatBan) || namXuatBan < 0)
  ) {
    return { error: "Năm xuất bản không hợp lệ." };
  }

  return {
    value: {
      tenSach,
      tacGia,
      nhaXuatBan: String(body.nhaXuatBan || "").trim() || null,
      namXuatBan,
      giaBan,
      soLuongTon,
      maDanhMuc,
      hinhAnh: sanitizeImageUrl(body.hinhAnh || "") || null,
      moTa: body.moTa ? String(body.moTa).trim() : null,
      trangThai: body.trangThai === undefined
        ? true
        : Boolean(body.trangThai),
    },
  };
}

async function createBook(req, res, next) {
  try {
    const parsed = readBookInput(req.body);

    if (parsed.error) {
      return validationError(res, parsed.error);
    }

    const b = parsed.value;
    const pool = await getPool();

    const category = await pool.request()
      .input("MaDanhMuc", sql.Int, b.maDanhMuc)
      .query(`
        SELECT MaDanhMuc
        FROM dbo.DanhMuc
        WHERE MaDanhMuc = @MaDanhMuc
          AND TrangThai = 1
      `);

    if (!category.recordset.length) {
      return validationError(res, "Danh mục không tồn tại hoặc đã bị ẩn.");
    }

    const result = await pool.request()
      .input("TenSach", sql.NVarChar(255), b.tenSach)
      .input("TacGia", sql.NVarChar(255), b.tacGia)
      .input("NhaXuatBan", sql.NVarChar(255), b.nhaXuatBan)
      .input("NamXuatBan", sql.Int, b.namXuatBan)
      .input("GiaBan", sql.Decimal(18, 2), b.giaBan)
      .input("SoLuongTon", sql.Int, b.soLuongTon)
      .input("HinhAnh", sql.NVarChar(1000), b.hinhAnh)
      .input("MoTa", sql.NVarChar(sql.MAX), b.moTa)
      .input("MaDanhMuc", sql.Int, b.maDanhMuc)
      .input("TrangThai", sql.Bit, b.trangThai ? 1 : 0)
      .query(`
        INSERT INTO dbo.Sach (
          TenSach, TacGia, NhaXuatBan,
          NamXuatBan, GiaBan, SoLuongTon,
          HinhAnh, MoTa, MaDanhMuc,
          TrangThai, NgayThem
        )
        OUTPUT INSERTED.MaSach
        VALUES (
          @TenSach, @TacGia, @NhaXuatBan,
          @NamXuatBan, @GiaBan, @SoLuongTon,
          @HinhAnh, @MoTa, @MaDanhMuc,
          @TrangThai, SYSDATETIME()
        )
      `);

    return res.status(201).json({
      success: true,
      message: "Thêm sách thành công.",
      maSach: result.recordset[0].MaSach,
    });

  } catch (err) {
    return next(err);
  }
}

async function updateBook(req, res, next) {
  try {
    const maSach = toPositiveInt(req.params.id, null);

    if (!maSach) {
      return validationError(res, "Mã sách không hợp lệ.");
    }

    const parsed = readBookInput(req.body);

    if (parsed.error) {
      return validationError(res, parsed.error);
    }

    const b = parsed.value;
    const pool = await getPool();

    const category = await pool.request()
      .input("MaDanhMuc", sql.Int, b.maDanhMuc)
      .query(`
        SELECT MaDanhMuc
        FROM dbo.DanhMuc
        WHERE MaDanhMuc = @MaDanhMuc
          AND TrangThai = 1
      `);

    if (!category.recordset.length) {
      return validationError(res, "Danh mục không hợp lệ.");
    }

    const features = await getSchemaFeatures();

    const request = pool.request()
      .input("MaSach", sql.Int, maSach)
      .input("TenSach", sql.NVarChar(255), b.tenSach)
      .input("TacGia", sql.NVarChar(255), b.tacGia)
      .input("NhaXuatBan", sql.NVarChar(255), b.nhaXuatBan)
      .input("NamXuatBan", sql.Int, b.namXuatBan)
      .input("GiaBan", sql.Decimal(18, 2), b.giaBan)
      .input("SoLuongTon", sql.Int, b.soLuongTon)
      .input("HinhAnh", sql.NVarChar(1000), b.hinhAnh)
      .input("MoTa", sql.NVarChar(sql.MAX), b.moTa)
      .input("MaDanhMuc", sql.Int, b.maDanhMuc)
      .input("TrangThai", sql.Bit, b.trangThai ? 1 : 0);

    const optional = [];

    if (features.hasGiaGoc && req.body.giaGoc !== undefined) {
      const giaGoc = toNonNegativeNumber(req.body.giaGoc, null);

      if (giaGoc === null) {
        return validationError(res, "Giá gốc không hợp lệ.");
      }

      request.input("GiaGoc", sql.Decimal(18, 2), giaGoc);
      optional.push("GiaGoc = @GiaGoc");
    }

    if (features.hasLaNoiBat) {
      request.input("LaNoiBat", sql.Bit, req.body.laNoiBat ? 1 : 0);
      optional.push("LaNoiBat = @LaNoiBat");
    }

    if (features.hasLaSachGiangSinh) {
      request.input("LaSachGiangSinh", sql.Bit, req.body.laSachGiangSinh ? 1 : 0);
      optional.push("LaSachGiangSinh = @LaSachGiangSinh");
    }

    const result = await request.query(`
      UPDATE dbo.Sach
      SET
        TenSach = @TenSach,
        TacGia = @TacGia,
        NhaXuatBan = @NhaXuatBan,
        NamXuatBan = @NamXuatBan,
        GiaBan = @GiaBan,
        SoLuongTon = @SoLuongTon,
        HinhAnh = @HinhAnh,
        MoTa = @MoTa,
        MaDanhMuc = @MaDanhMuc,
        TrangThai = @TrangThai
        ${optional.length ? ", " + optional.join(", ") : ""}
      OUTPUT INSERTED.MaSach
      WHERE MaSach = @MaSach
    `);

    if (!result.recordset.length) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy sách.",
      });
    }

    return res.json({
      success: true,
      message: "Cập nhật sách thành công.",
      maSach,
    });

  } catch (err) {
    return next(err);
  }
}

async function softDeleteBook(req, res, next) {
  try {
    const maSach = toPositiveInt(req.params.id, null);

    if (!maSach) {
      return validationError(res, "Mã sách không hợp lệ.");
    }

    const pool = await getPool();

    const result = await pool.request()
      .input("MaSach", sql.Int, maSach)
      .query(`
        UPDATE dbo.Sach
        SET TrangThai = 0
        OUTPUT INSERTED.MaSach
        WHERE MaSach = @MaSach
      `);

    if (!result.recordset.length) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy sách.",
      });
    }

    return res.json({
      success: true,
      message: "Đã ngừng bán sách.",
    });

  } catch (err) {
    return next(err);
  }
}

async function updateInventoryStock(req, res, next) {
  try {
    const maSach = toPositiveInt(req.params.id, null);
    const soLuongTon = toNonNegativeNumber(req.body.soLuongTon, null);

    if (
      !maSach ||
      soLuongTon === null ||
      !Number.isInteger(soLuongTon)
    ) {
      return validationError(
        res,
        "Số lượng tồn kho phải là số nguyên không âm."
      );
    }

    const pool = await getPool();

    const result = await pool.request()
      .input("MaSach", sql.Int, maSach)
      .input("SoLuongTon", sql.Int, soLuongTon)
      .query(`
        UPDATE dbo.Sach
        SET SoLuongTon = @SoLuongTon
        OUTPUT INSERTED.MaSach
        WHERE MaSach = @MaSach
      `);

    if (!result.recordset.length) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy sách.",
      });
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

// ===============================
// 8. DANH MỤC SÁCH
// ===============================

async function listCategories(req, res) {
  try {
    const pool = await getPool();

    const result = await pool.request().query(`
      SELECT
        MaDanhMuc AS maDanhMuc,
        TenDanhMuc AS tenDanhMuc,
        MoTa AS moTa,
        TrangThai AS trangThai,
        NgayTao AS ngayTao
      FROM DanhMuc
      ORDER BY MaDanhMuc DESC
    `);

    return res.json({
      success: true,
      categories: result.recordset,
    });
  } catch (error) {
    console.error("listCategories:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể tải danh sách danh mục.",
    });
  }
}

async function createCategory(req, res) {
  try {
    const tenDanhMuc = String(req.body.tenDanhMuc || "").trim();
    const moTa = String(req.body.moTa || "").trim();

    if (!tenDanhMuc) {
      return validationError(res, "Tên danh mục không được để trống.");
    }

    const pool = await getPool();

    const duplicate = await pool.request()
      .input("tenDanhMuc", sql.NVarChar(255), tenDanhMuc)
      .query(`
        SELECT TOP 1 MaDanhMuc
        FROM DanhMuc
        WHERE TenDanhMuc = @tenDanhMuc
      `);

    if (duplicate.recordset.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Tên danh mục đã tồn tại.",
      });
    }

    const result = await pool.request()
      .input("tenDanhMuc", sql.NVarChar(255), tenDanhMuc)
      .input("moTa", sql.NVarChar(sql.MAX), moTa)
      .query(`
        INSERT INTO DanhMuc (
          TenDanhMuc,
          MoTa,
          TrangThai,
          NgayTao
        )
        OUTPUT
          INSERTED.MaDanhMuc AS maDanhMuc,
          INSERTED.TenDanhMuc AS tenDanhMuc,
          INSERTED.MoTa AS moTa,
          INSERTED.TrangThai AS trangThai,
          INSERTED.NgayTao AS ngayTao
        VALUES (
          @tenDanhMuc,
          @moTa,
          1,
          GETDATE()
        )
      `);

    return res.status(201).json({
      success: true,
      message: "Thêm danh mục thành công.",
      category: result.recordset[0],
    });
  } catch (error) {
    console.error("createCategory:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể thêm danh mục.",
    });
  }
}

async function updateCategory(req, res) {
  try {
    const maDanhMuc = toPositiveInt(req.params.id);
    const tenDanhMuc = String(req.body.tenDanhMuc || "").trim();
    const moTa = String(req.body.moTa || "").trim();

    if (!maDanhMuc) {
      return validationError(res, "Mã danh mục không hợp lệ.");
    }

    if (!tenDanhMuc) {
      return validationError(res, "Tên danh mục không được để trống.");
    }

    const pool = await getPool();

    const duplicate = await pool.request()
      .input("maDanhMuc", sql.Int, maDanhMuc)
      .input("tenDanhMuc", sql.NVarChar(255), tenDanhMuc)
      .query(`
        SELECT TOP 1 MaDanhMuc
        FROM DanhMuc
        WHERE TenDanhMuc = @tenDanhMuc
          AND MaDanhMuc <> @maDanhMuc
      `);

    if (duplicate.recordset.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Tên danh mục đã được sử dụng.",
      });
    }

    const result = await pool.request()
      .input("maDanhMuc", sql.Int, maDanhMuc)
      .input("tenDanhMuc", sql.NVarChar(255), tenDanhMuc)
      .input("moTa", sql.NVarChar(sql.MAX), moTa)
      .query(`
        UPDATE DanhMuc
        SET
          TenDanhMuc = @tenDanhMuc,
          MoTa = @moTa
        OUTPUT
          INSERTED.MaDanhMuc AS maDanhMuc,
          INSERTED.TenDanhMuc AS tenDanhMuc,
          INSERTED.MoTa AS moTa,
          INSERTED.TrangThai AS trangThai,
          INSERTED.NgayTao AS ngayTao
        WHERE MaDanhMuc = @maDanhMuc
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy danh mục.",
      });
    }

    return res.json({
      success: true,
      message: "Cập nhật danh mục thành công.",
      category: result.recordset[0],
    });
  } catch (error) {
    console.error("updateCategory:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể cập nhật danh mục.",
    });
  }
}

async function softDeleteCategory(req, res) {
  try {
    const maDanhMuc = toPositiveInt(req.params.id);

    if (!maDanhMuc) {
      return validationError(res, "Mã danh mục không hợp lệ.");
    }

    const pool = await getPool();

    const books = await pool.request()
      .input("maDanhMuc", sql.Int, maDanhMuc)
      .query(`
        SELECT COUNT(*) AS total
        FROM Sach
        WHERE MaDanhMuc = @maDanhMuc
          AND TrangThai = 1
      `);

    if (books.recordset[0].total > 0) {
      return res.status(409).json({
        success: false,
        message: "Danh mục đang có sách hoạt động. Hãy chuyển hoặc ẩn các sách trước.",
      });
    }

    const result = await pool.request()
      .input("maDanhMuc", sql.Int, maDanhMuc)
      .query(`
        UPDATE DanhMuc
        SET TrangThai = 0
        WHERE MaDanhMuc = @maDanhMuc
          AND TrangThai = 1
      `);

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy danh mục hoặc danh mục đã bị ẩn.",
      });
    }

    return res.json({
      success: true,
      message: "Đã ẩn danh mục thành công.",
    });
  } catch (error) {
    console.error("softDeleteCategory:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể ẩn danh mục.",
    });
  }
}


// ===============================
// 9. QUẢN LÝ ĐƠN HÀNG
// ===============================

async function listOrders(req, res) {
  try {
    const pool = await getPool();

    const result = await pool.request().query(`
      SELECT
        dh.MaDonHang AS maDonHang,
        dh.MaKhachHang AS maKhachHang,
        kh.HoTen AS tenKhachHang,
        kh.Email AS email,
        dh.HoTenNguoiNhan AS hoTenNguoiNhan,
        dh.SoDienThoaiNhan AS soDienThoaiNhan,
        dh.DiaChiNhan AS diaChiNhan,
        dh.NgayDat AS ngayDat,
        dh.TongTien AS tongTien,
        dh.TrangThai AS trangThai,
        dh.GhiChu AS ghiChu
      FROM DonHang dh
      LEFT JOIN KhachHang kh
        ON dh.MaKhachHang = kh.MaKhachHang
      ORDER BY dh.NgayDat DESC, dh.MaDonHang DESC
    `);

    return res.json({
      success: true,
      orders: result.recordset,
    });
  } catch (error) {
    console.error("listOrders:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể tải danh sách đơn hàng.",
    });
  }
}

async function getOrderDetailAdmin(req, res) {
  try {
    const maDonHang = toPositiveInt(req.params.id);

    if (!maDonHang) {
      return validationError(res, "Mã đơn hàng không hợp lệ.");
    }

    const pool = await getPool();

    const orderResult = await pool.request()
      .input("maDonHang", sql.Int, maDonHang)
      .query(`
        SELECT
          dh.MaDonHang AS maDonHang,
          dh.MaKhachHang AS maKhachHang,
          kh.HoTen AS tenKhachHang,
          kh.Email AS email,
          dh.HoTenNguoiNhan AS hoTenNguoiNhan,
          dh.SoDienThoaiNhan AS soDienThoaiNhan,
          dh.DiaChiNhan AS diaChiNhan,
          dh.NgayDat AS ngayDat,
          dh.TongTien AS tongTien,
          dh.TrangThai AS trangThai,
          dh.GhiChu AS ghiChu
        FROM DonHang dh
        LEFT JOIN KhachHang kh
          ON dh.MaKhachHang = kh.MaKhachHang
        WHERE dh.MaDonHang = @maDonHang
      `);

    if (orderResult.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy đơn hàng.",
      });
    }

    const detailResult = await pool.request()
      .input("maDonHang", sql.Int, maDonHang)
      .query(`
        SELECT
          ct.MaChiTietDonHang AS maChiTietDonHang,
          ct.MaSach AS maSach,
          s.TenSach AS tenSach,
          s.TacGia AS tacGia,
          s.HinhAnh AS hinhAnh,
          ct.SoLuong AS soLuong,
          ct.DonGia AS donGia,
          (ct.SoLuong * ct.DonGia) AS thanhTien
        FROM ChiTietDonHang ct
        LEFT JOIN Sach s
          ON ct.MaSach = s.MaSach
        WHERE ct.MaDonHang = @maDonHang
        ORDER BY ct.MaChiTietDonHang
      `);

    return res.json({
      success: true,
      order: orderResult.recordset[0],
      details: detailResult.recordset,
    });
  } catch (error) {
    console.error("getOrderDetailAdmin:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể tải chi tiết đơn hàng.",
    });
  }
}

async function updateOrderStatus(req, res) {
  try {
    const maDonHang = toPositiveInt(req.params.id);
    const trangThai = String(req.body.trangThai || "").trim();

    if (!maDonHang) {
      return validationError(res, "Mã đơn hàng không hợp lệ.");
    }

    if (!VALID_ORDER_STATUSES.includes(trangThai)) {
      return validationError(res, "Trạng thái đơn hàng không hợp lệ.");
    }

    const pool = await getPool();

    const result = await pool.request()
      .input("maDonHang", sql.Int, maDonHang)
      .input("trangThai", sql.NVarChar(50), trangThai)
      .query(`
        UPDATE DonHang
        SET TrangThai = @trangThai
        OUTPUT
          INSERTED.MaDonHang AS maDonHang,
          INSERTED.TrangThai AS trangThai
        WHERE MaDonHang = @maDonHang
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy đơn hàng.",
      });
    }

    return res.json({
      success: true,
      message: "Cập nhật trạng thái đơn hàng thành công.",
      order: result.recordset[0],
    });
  } catch (error) {
    console.error("updateOrderStatus:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể cập nhật trạng thái đơn hàng.",
    });
  }
}


// ===============================
// 10. QUẢN LÝ KHÁCH HÀNG
// ===============================

async function listCustomers(req, res) {
  try {
    const pool = await getPool();

    const result = await pool.request().query(`
      SELECT
        MaKhachHang AS maKhachHang,
        TenDangNhap AS tenDangNhap,
        HoTen AS hoTen,
        Email AS email,
        SoDienThoai AS soDienThoai,
        DiaChi AS diaChi,
        VaiTro AS vaiTro,
        TrangThai AS trangThai,
        NgayTao AS ngayTao
      FROM KhachHang
      ORDER BY NgayTao DESC, MaKhachHang DESC
    `);

    return res.json({
      success: true,
      customers: result.recordset,
    });
  } catch (error) {
    console.error("listCustomers:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể tải danh sách khách hàng.",
    });
  }
}

async function toggleCustomerStatus(req, res) {
  try {
    const maKhachHang = toPositiveInt(req.params.id);

    if (!maKhachHang) {
      return validationError(res, "Mã khách hàng không hợp lệ.");
    }

    const pool = await getPool();

    const result = await pool.request()
      .input("maKhachHang", sql.Int, maKhachHang)
      .query(`
        UPDATE KhachHang
        SET TrangThai =
          CASE
            WHEN TrangThai = 1 THEN 0
            ELSE 1
          END
        OUTPUT
          INSERTED.MaKhachHang AS maKhachHang,
          INSERTED.TrangThai AS trangThai
        WHERE MaKhachHang = @maKhachHang
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy khách hàng.",
      });
    }

    return res.json({
      success: true,
      message: "Đã thay đổi trạng thái khách hàng.",
      customer: result.recordset[0],
    });
  } catch (error) {
    console.error("toggleCustomerStatus:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể thay đổi trạng thái khách hàng.",
    });
  }
}


// ===============================
// 11. EXPORT CÁC CONTROLLER
// ===============================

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
