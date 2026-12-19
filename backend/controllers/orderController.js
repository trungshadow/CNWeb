const { sql, getPool } = require("../config/database");
const { isValidPhone, toPositiveInt } = require("../utils/validators");

async function createOrder(req, res, next) {
  try {
    const hoTenNguoiNhan = String(req.body.hoTenNguoiNhan || "").trim();
    const soDienThoaiNhan = String(req.body.soDienThoaiNhan || "").trim();
    const diaChiNhan = String(req.body.diaChiNhan || "").trim();
    const ghiChu = req.body.ghiChu ? String(req.body.ghiChu).trim() : null;

    if (!hoTenNguoiNhan || hoTenNguoiNhan.length < 2) {
      return res.status(400).json({
        success: false,
        message: "Họ tên người nhận không được để trống.",
      });
    }
    if (!isValidPhone(soDienThoaiNhan)) {
      return res.status(400).json({
        success: false,
        message: "Số điện thoại người nhận không hợp lệ.",
      });
    }
    if (!diaChiNhan || diaChiNhan.length < 5) {
      return res.status(400).json({
        success: false,
        message: "Địa chỉ nhận hàng phải đầy đủ (ít nhất 5 ký tự).",
      });
    }

    const pool = await getPool();
    const result = await pool
      .request()
      .input("MaKhachHang", sql.Int, req.user.maKhachHang)
      .input("HoTenNguoiNhan", sql.NVarChar(100), hoTenNguoiNhan)
      .input("SoDienThoaiNhan", sql.VarChar(15), soDienThoaiNhan)
      .input("DiaChiNhan", sql.NVarChar(255), diaChiNhan)
      .input("GhiChu", sql.NVarChar(500), ghiChu)
      .execute("TaoDonHang");

    const row = result.recordset[0];
    return res.status(201).json({
      success: true,
      message: "Đặt hàng thành công!",
      order: {
        maDonHang: row.MaDonHang,
        tongTien: Number(row.TongTien),
        trangThai: "Cho xac nhan",
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function getMyOrders(req, res, next) {
  try {
    const pool = await getPool();
    const result = await pool
      .request()
      .input("MaKhachHang", sql.Int, req.user.maKhachHang)
      .execute("XemDonHangCuaKhachHang");

    return res.json({
      success: true,
      orders: result.recordset.map((row) => ({
        maDonHang: row.MaDonHang,
        ngayDat: row.NgayDat,
        hoTenNguoiNhan: row.HoTenNguoiNhan,
        soDienThoaiNhan: row.SoDienThoaiNhan,
        diaChiNhan: row.DiaChiNhan,
        tongTien: Number(row.TongTien),
        trangThai: row.TrangThai,
        ghiChu: row.GhiChu || "",
      })),
    });
  } catch (err) {
    return next(err);
  }
}

async function getOrderDetail(req, res, next) {
  try {
    const maDonHang = toPositiveInt(req.params.id, null);
    if (!maDonHang) {
      return res.status(400).json({
        success: false,
        message: "Mã đơn hàng không hợp lệ.",
      });
    }

    const pool = await getPool();

    // Kiem tra quyen so huu & lay thong tin chi tiet bang SP XemChiTietDonHang.
    const detailResult = await pool
      .request()
      .input("MaDonHang", sql.Int, maDonHang)
      .input("MaKhachHang", sql.Int, req.user.maKhachHang)
      .execute("XemChiTietDonHang");

    const headerResult = await pool
      .request()
      .input("MaDonHang", sql.Int, maDonHang)
      .input("MaKhachHang", sql.Int, req.user.maKhachHang)
      .query(`
        SELECT
          MaDonHang, NgayDat, HoTenNguoiNhan, SoDienThoaiNhan,
          DiaChiNhan, TongTien, TrangThai, GhiChu
        FROM dbo.DonHang
        WHERE MaDonHang = @MaDonHang AND MaKhachHang = @MaKhachHang
      `);

    const header = headerResult.recordset[0];

    // Bo sung HinhAnh cho tung san pham de hien thi dep tren UI.
    const imagesResult = await pool
      .request()
      .input("MaDonHang", sql.Int, maDonHang)
      .query(`
        SELECT CT.MaSach, S.HinhAnh, S.TacGia
        FROM dbo.ChiTietDonHang AS CT
        INNER JOIN dbo.Sach AS S ON S.MaSach = CT.MaSach
        WHERE CT.MaDonHang = @MaDonHang
      `);
    const metaMap = new Map(
      imagesResult.recordset.map((r) => [r.MaSach, { hinhAnh: r.HinhAnh || "", tacGia: r.TacGia }])
    );

    return res.json({
      success: true,
      order: {
        maDonHang: header.MaDonHang,
        ngayDat: header.NgayDat,
        hoTenNguoiNhan: header.HoTenNguoiNhan,
        soDienThoaiNhan: header.SoDienThoaiNhan,
        diaChiNhan: header.DiaChiNhan,
        tongTien: Number(header.TongTien),
        trangThai: header.TrangThai,
        ghiChu: header.GhiChu || "",
      },
      items: detailResult.recordset.map((row) => ({
        maSach: row.MaSach,
        tenSach: row.TenSach,
        tacGia: metaMap.get(row.MaSach)?.tacGia || "",
        hinhAnh: metaMap.get(row.MaSach)?.hinhAnh || "",
        soLuong: Number(row.SoLuong),
        donGia: Number(row.DonGia),
        thanhTien: Number(row.ThanhTien),
      })),
    });
  } catch (err) {
    return next(err);
  }
}

async function cancelOrder(req, res, next) {
  try {
    const maDonHang = toPositiveInt(req.params.id, null);
    if (!maDonHang) {
      return res.status(400).json({
        success: false,
        message: "Mã đơn hàng không hợp lệ.",
      });
    }

    const pool = await getPool();
    await pool
      .request()
      .input("MaDonHang", sql.Int, maDonHang)
      .input("MaKhachHang", sql.Int, req.user.maKhachHang)
      .execute("HuyDonHang");

    return res.json({
      success: true,
      message: "Đã hủy đơn hàng thành công. Số lượng sách đã được hoàn lại kho.",
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createOrder,
  getMyOrders,
  getOrderDetail,
  cancelOrder,
};
