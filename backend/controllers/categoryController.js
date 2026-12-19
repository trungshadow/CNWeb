const { getPool } = require("../config/database");

async function getCategories(_req, res, next) {
  try {
    const pool = await getPool();
    const result = await pool.request().query(`
      SELECT
        DM.MaDanhMuc,
        DM.TenDanhMuc,
        DM.MoTa,
        DM.TrangThai,
        DM.NgayTao,
        COUNT(CASE WHEN S.TrangThai = 1 THEN 1 END) AS SoLuongSach
      FROM dbo.DanhMuc AS DM
      LEFT JOIN dbo.Sach AS S
        ON S.MaDanhMuc = DM.MaDanhMuc
      WHERE DM.TrangThai = 1
      GROUP BY DM.MaDanhMuc, DM.TenDanhMuc, DM.MoTa, DM.TrangThai, DM.NgayTao
      ORDER BY DM.TenDanhMuc ASC
    `);

    return res.json({
      success: true,
      categories: result.recordset.map((row) => ({
        maDanhMuc: row.MaDanhMuc,
        tenDanhMuc: row.TenDanhMuc,
        moTa: row.MoTa || "",
        trangThai: Boolean(row.TrangThai),
        ngayTao: row.NgayTao,
        soLuongSach: Number(row.SoLuongSach || 0),
      })),
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getCategories,
};
