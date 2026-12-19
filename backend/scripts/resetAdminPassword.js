
const { sql, getPool } = require("../config/database");

async function resetAdminPassword() {
  const hash = process.argv[2];

  if (!hash || !/^\$2[aby]\$10\$/.test(hash)) {
    throw new Error("Hash bcrypt khong hop le.");
  }

  const pool = await getPool();

  const result = await pool
    .request()
    .input("username", sql.VarChar(50), "admin")
    .query(`
      SELECT MaKhachHang, TenDangNhap, VaiTro
      FROM dbo.KhachHang
      WHERE LOWER(TenDangNhap) = LOWER(@username)
    `);

  if (result.recordset.length === 0) {
    throw new Error("Khong tim thay tai khoan admin.");
  }

  const admin = result.recordset[0];

  if (String(admin.VaiTro).toUpperCase() !== "ADMIN") {
    throw new Error("Tai khoan tim thay khong co vai tro ADMIN.");
  }

  const updated = await pool
    .request()
    .input("id", sql.Int, admin.MaKhachHang)
    .input("hash", sql.VarChar(255), hash)
    .query(`
      UPDATE dbo.KhachHang
      SET MatKhau = @hash
      WHERE MaKhachHang = @id
        AND VaiTro = 'ADMIN'
    `);

  if (updated.rowsAffected[0] !== 1) {
    throw new Error("Khong cap nhat duoc tai khoan Admin.");
  }

  console.log("Da cap nhat mat khau Admin thanh cong!");
  console.log("Ten dang nhap: admin");

  await pool.close();
}

resetAdminPassword().catch((error) => {
  console.error("LOI:", error.message);
  process.exitCode = 1;
});
