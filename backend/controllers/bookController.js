const { sql, getPool, getSchemaFeatures } = require("../config/database");
const { toPositiveInt, toNonNegativeNumber } = require("../utils/validators");

function formatBook(row) {
  const giaBan = Number(row.GiaBan);
  const giaGoc = row.GiaGoc !== null && row.GiaGoc !== undefined ? Number(row.GiaGoc) : null;
  const phanTramGiam =
    giaGoc && giaGoc > giaBan ? Math.round(((giaGoc - giaBan) / giaGoc) * 100) : 0;

  return {
    maSach: row.MaSach,
    tenSach: row.TenSach,
    tacGia: row.TacGia,
    nhaXuatBan: row.NhaXuatBan || "",
    namXuatBan: row.NamXuatBan,
    giaBan,
    giaGoc,
    phanTramGiam,
    soLuongTon: Number(row.SoLuongTon || 0),
    hinhAnh: row.HinhAnh || "",
    moTa: row.MoTa || "",
    maDanhMuc: row.MaDanhMuc,
    tenDanhMuc: row.TenDanhMuc,
    laNoiBat: Boolean(row.LaNoiBat),
    laSachGiangSinh: Boolean(row.LaSachGiangSinh),
    trangThai: row.TrangThai === undefined ? true : Boolean(row.TrangThai),
    ngayThem: row.NgayThem,
    daBan: Number(row.DaBan || 0),
  };
}

function buildOptionalColumns(features) {
  return {
    giaGocSelect: features.hasGiaGoc ? "S.GiaGoc" : "CAST(NULL AS DECIMAL(18,2)) AS GiaGoc",
    laNoiBatSelect: features.hasLaNoiBat ? "S.LaNoiBat" : "CAST(0 AS BIT) AS LaNoiBat",
    laGiangSinhSelect: features.hasLaSachGiangSinh
      ? "S.LaSachGiangSinh"
      : "CAST(0 AS BIT) AS LaSachGiangSinh",
  };
}

async function getBooks(req, res, next) {
  try {
    const page = toPositiveInt(req.query.page, 1);
    const limit = Math.min(toPositiveInt(req.query.limit, 8), 48);
    const keyword = req.query.keyword ? String(req.query.keyword).trim() : "";
    const categoryId = toPositiveInt(req.query.categoryId, null);
    const minPrice = toNonNegativeNumber(req.query.minPrice, null);
    const maxPrice = toNonNegativeNumber(req.query.maxPrice, null);
    const collection = String(req.query.collection || "").trim().toLowerCase();
    const sort = String(req.query.sort || "newest").trim().toLowerCase();
    const inStockOnly = String(req.query.inStockOnly || "").toLowerCase() === "true";

    const pool = await getPool();
    const features = await getSchemaFeatures();
    const opt = buildOptionalColumns(features);

    const conditions = ["S.TrangThai = 1", "DM.TrangThai = 1"];
    const request = pool.request();

    if (keyword) {
      request.input("TuKhoa", sql.NVarChar(200), keyword);
      conditions.push(`(
        S.TenSach LIKE N'%' + @TuKhoa + N'%'
        OR S.TacGia LIKE N'%' + @TuKhoa + N'%'
        OR S.NhaXuatBan LIKE N'%' + @TuKhoa + N'%'
        OR DM.TenDanhMuc LIKE N'%' + @TuKhoa + N'%'
      )`);
    }

    if (categoryId) {
      request.input("MaDanhMuc", sql.Int, categoryId);
      conditions.push("S.MaDanhMuc = @MaDanhMuc");
    }

    if (minPrice !== null) {
      request.input("MinPrice", sql.Decimal(18, 2), minPrice);
      conditions.push("S.GiaBan >= @MinPrice");
    }

    if (maxPrice !== null) {
      request.input("MaxPrice", sql.Decimal(18, 2), maxPrice);
      conditions.push("S.GiaBan <= @MaxPrice");
    }

    if (inStockOnly) {
      conditions.push("S.SoLuongTon > 0");
    }

    if (collection === "featured" && features.hasLaNoiBat) {
      conditions.push("S.LaNoiBat = 1");
    } else if (collection === "christmas" && features.hasLaSachGiangSinh) {
      conditions.push("S.LaSachGiangSinh = 1");
    } else if (collection === "discount" && features.hasGiaGoc) {
      conditions.push("S.GiaGoc IS NOT NULL AND S.GiaGoc > S.GiaBan");
    } else if (collection === "discount" && !features.hasGiaGoc) {
      conditions.push("1 = 0");
    }

    const orderByMap = {
      newest: "S.NgayThem DESC, S.MaSach DESC",
      price_asc: "S.GiaBan ASC, S.MaSach DESC",
      price_desc: "S.GiaBan DESC, S.MaSach DESC",
      bestseller: "ISNULL(SOLD.DaBan, 0) DESC, S.MaSach DESC",
      discount: features.hasGiaGoc
        ? "CASE WHEN S.GiaGoc IS NOT NULL AND S.GiaGoc > S.GiaBan THEN (S.GiaGoc - S.GiaBan) / NULLIF(S.GiaGoc, 0) ELSE 0 END DESC, S.MaSach DESC"
        : "S.MaSach DESC",
      title_asc: "S.TenSach ASC",
    };

    const effectiveOrderBy =
      collection === "bestseller" && !req.query.sort
        ? orderByMap.bestseller
        : collection === "discount" && !req.query.sort
        ? orderByMap.discount
        : orderByMap[sort] || orderByMap.newest;

    const offset = (page - 1) * limit;
    request.input("Offset", sql.Int, offset);
    request.input("Limit", sql.Int, limit);

    const whereClause = conditions.join(" AND ");
    const query = `
      WITH SoldStats AS (
        SELECT
          CT.MaSach,
          SUM(CT.SoLuong) AS DaBan
        FROM dbo.ChiTietDonHang AS CT
        INNER JOIN dbo.DonHang AS DH
          ON DH.MaDonHang = CT.MaDonHang
        WHERE DH.TrangThai <> N'Da huy'
        GROUP BY CT.MaSach
      )
      SELECT
        S.MaSach,
        S.TenSach,
        S.TacGia,
        S.NhaXuatBan,
        S.NamXuatBan,
        S.GiaBan,
        ${opt.giaGocSelect},
        S.SoLuongTon,
        S.HinhAnh,
        S.MoTa,
        S.MaDanhMuc,
        DM.TenDanhMuc,
        ${opt.laNoiBatSelect},
        ${opt.laGiangSinhSelect},
        S.TrangThai,
        S.NgayThem,
        ISNULL(SOLD.DaBan, 0) AS DaBan,
        COUNT(*) OVER() AS TongSoSach
      FROM dbo.Sach AS S
      INNER JOIN dbo.DanhMuc AS DM
        ON DM.MaDanhMuc = S.MaDanhMuc
      LEFT JOIN SoldStats AS SOLD
        ON SOLD.MaSach = S.MaSach
      WHERE ${whereClause}
      ORDER BY ${effectiveOrderBy}
      OFFSET @Offset ROWS
      FETCH NEXT @Limit ROWS ONLY
    `;

    const result = await request.query(query);
    const totalItems =
      result.recordset.length > 0 ? Number(result.recordset[0].TongSoSach) : 0;
    const totalPages = Math.max(1, Math.ceil(totalItems / limit));

    return res.json({
      success: true,
      books: result.recordset.map(formatBook),
      pagination: {
        page,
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

async function getHomeSections(_req, res, next) {
  try {
    const pool = await getPool();
    const features = await getSchemaFeatures();
    const opt = buildOptionalColumns(features);

    const baseResult = await pool.request().query(`
      WITH SoldStats AS (
        SELECT
          CT.MaSach,
          SUM(CT.SoLuong) AS DaBan
        FROM dbo.ChiTietDonHang AS CT
        INNER JOIN dbo.DonHang AS DH
          ON DH.MaDonHang = CT.MaDonHang
        WHERE DH.TrangThai <> N'Da huy'
        GROUP BY CT.MaSach
      )
      SELECT
        S.MaSach,
        S.TenSach,
        S.TacGia,
        S.NhaXuatBan,
        S.NamXuatBan,
        S.GiaBan,
        ${opt.giaGocSelect},
        S.SoLuongTon,
        S.HinhAnh,
        S.MoTa,
        S.MaDanhMuc,
        DM.TenDanhMuc,
        ${opt.laNoiBatSelect},
        ${opt.laGiangSinhSelect},
        S.TrangThai,
        S.NgayThem,
        ISNULL(SOLD.DaBan, 0) AS DaBan
      FROM dbo.Sach AS S
      INNER JOIN dbo.DanhMuc AS DM
        ON DM.MaDanhMuc = S.MaDanhMuc
      LEFT JOIN SoldStats AS SOLD
        ON SOLD.MaSach = S.MaSach
      WHERE S.TrangThai = 1 AND DM.TrangThai = 1
      ORDER BY S.MaSach DESC
    `);

    const allBooks = baseResult.recordset.map(formatBook);

    const featured = (
      features.hasLaNoiBat ? allBooks.filter((b) => b.laNoiBat) : allBooks
    ).slice(0, 4);
    const christmasGifts = (
      features.hasLaSachGiangSinh
        ? allBooks.filter((b) => b.laSachGiangSinh)
        : allBooks
    ).slice(0, 4);
    const discounted = allBooks
      .filter((b) => b.phanTramGiam > 0)
      .sort((a, b) => b.phanTramGiam - a.phanTramGiam)
      .slice(0, 4);
    const bestSellers = [...allBooks]
      .sort((a, b) => b.daBan - a.daBan || b.soLuongTon - a.soLuongTon)
      .slice(0, 4);
    const newArrivals = [...allBooks]
      .sort(
        (a, b) =>
          new Date(b.ngayThem).getTime() - new Date(a.ngayThem).getTime() ||
          b.maSach - a.maSach
      )
      .slice(0, 4);

    const catResult = await pool.request().query(`
      SELECT
        DM.MaDanhMuc,
        DM.TenDanhMuc,
        DM.MoTa,
        COUNT(CASE WHEN S.TrangThai = 1 THEN 1 END) AS SoLuongSach
      FROM dbo.DanhMuc AS DM
      LEFT JOIN dbo.Sach AS S
        ON S.MaDanhMuc = DM.MaDanhMuc
      WHERE DM.TrangThai = 1
      GROUP BY DM.MaDanhMuc, DM.TenDanhMuc, DM.MoTa
      ORDER BY DM.TenDanhMuc ASC
    `);

    return res.json({
      success: true,
      sections: {
        featured: featured.length ? featured : allBooks.slice(0, 4),
        bestSellers,
        newArrivals,
        discounted,
        christmasGifts: christmasGifts.length
          ? christmasGifts
          : allBooks.slice(0, 4),
      },
      categories: catResult.recordset.map((c) => ({
        maDanhMuc: c.MaDanhMuc,
        tenDanhMuc: c.TenDanhMuc,
        moTa: c.MoTa || "",
        soLuongSach: Number(c.SoLuongSach || 0),
      })),
      schemaFeatures: features,
    });
  } catch (err) {
    return next(err);
  }
}

async function getBookById(req, res, next) {
  try {
    const id = toPositiveInt(req.params.id, null);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Mã sách không hợp lệ.",
      });
    }

    const pool = await getPool();
    const features = await getSchemaFeatures();
    const opt = buildOptionalColumns(features);

    const result = await pool
      .request()
      .input("MaSach", sql.Int, id)
      .query(`
        WITH SoldStats AS (
          SELECT
            CT.MaSach,
            SUM(CT.SoLuong) AS DaBan
          FROM dbo.ChiTietDonHang AS CT
          INNER JOIN dbo.DonHang AS DH
            ON DH.MaDonHang = CT.MaDonHang
          WHERE DH.TrangThai <> N'Da huy'
            AND CT.MaSach = @MaSach
          GROUP BY CT.MaSach
        )
        SELECT
          S.MaSach,
          S.TenSach,
          S.TacGia,
          S.NhaXuatBan,
          S.NamXuatBan,
          S.GiaBan,
          ${opt.giaGocSelect},
          S.SoLuongTon,
          S.HinhAnh,
          S.MoTa,
          S.MaDanhMuc,
          DM.TenDanhMuc,
          ${opt.laNoiBatSelect},
          ${opt.laGiangSinhSelect},
          S.TrangThai,
          S.NgayThem,
          ISNULL(SOLD.DaBan, 0) AS DaBan
        FROM dbo.Sach AS S
        INNER JOIN dbo.DanhMuc AS DM
          ON DM.MaDanhMuc = S.MaDanhMuc
        LEFT JOIN SoldStats AS SOLD
          ON SOLD.MaSach = S.MaSach
        WHERE S.MaSach = @MaSach
          AND S.TrangThai = 1
          AND DM.TrangThai = 1
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy sách hoặc sách đã ngừng bán.",
      });
    }

    const book = formatBook(result.recordset[0]);

    const relatedResult = await pool
      .request()
      .input("MaDanhMuc", sql.Int, book.maDanhMuc)
      .input("MaSach", sql.Int, book.maSach)
      .query(`
        SELECT TOP 4
          S.MaSach,
          S.TenSach,
          S.TacGia,
          S.NhaXuatBan,
          S.NamXuatBan,
          S.GiaBan,
          ${opt.giaGocSelect},
          S.SoLuongTon,
          S.HinhAnh,
          S.MoTa,
          S.MaDanhMuc,
          DM.TenDanhMuc,
          ${opt.laNoiBatSelect},
          ${opt.laGiangSinhSelect},
          S.TrangThai,
          S.NgayThem,
          0 AS DaBan
        FROM dbo.Sach AS S
        INNER JOIN dbo.DanhMuc AS DM
          ON DM.MaDanhMuc = S.MaDanhMuc
        WHERE S.MaDanhMuc = @MaDanhMuc
          AND S.MaSach <> @MaSach
          AND S.TrangThai = 1
          AND DM.TrangThai = 1
        ORDER BY S.MaSach DESC
      `);

    return res.json({
      success: true,
      book,
      relatedBooks: relatedResult.recordset.map(formatBook),
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getBooks,
  getHomeSections,
  getBookById,
  formatBook,
};
