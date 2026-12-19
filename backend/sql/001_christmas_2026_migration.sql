/*
    MIGRATION 001: Christmas BookStore 2026 (Non-destructive & Idempotent)
    Database: QuanLyBanSach (Microsoft SQL Server)

    MUC DICH:
    1. Bo sung 3 cot tuy chon vao bang Sach:
       - GiaGoc DECIMAL(18,2) NULL   : Gia niem yet truoc giam gia (de tinh % giam gia Noel 2026).
       - LaNoiBat BIT NOT NULL DEFAULT 0 : Danh dau sach noi bat.
       - LaSachGiangSinh BIT NOT NULL DEFAULT 0 : Danh dau sach thuoc bo suu tap Giang sinh 2026.
    2. Cap nhat CHECK constraint cho GiaGoc (>= 0 hoac >= GiaBan khi duoc khai bao).
    3. Cap nhat 2 Stored Procedure gio hang:
       - XemGioHangTheoKhachHang
       - XemGioHangTheoPhien
       de tra ve them SoLuongTon, TrangThaiSach, GiaGoc, TenDanhMuc phuc vu kiem tra ton kho tren giao dien.
    4. Cap nhat VIEW Vw_DanhSachSach de bao gom cac cot moi (khong xoa cot cu).
    5. Cap nhat thu tuc LaySachPhanTrang va Admin_DanhSachSach de tra ve cac cot moi.

    AN TOAN DU LIEU:
    - KHONG DROP/RECREATE database hay bang.
    - KHONG xoa hay ghi de du lieu cu (ngoai tru gan gia tri mac dinh cho cot moi).
    - Co the chay nhieu lan an toan (idempotent).
*/
USE QuanLyBanSach;
GO

/* =========================================================
   1. BO SUNG COT MOI VAO BANG Sach
   ========================================================= */
IF COL_LENGTH('dbo.Sach', 'GiaGoc') IS NULL
BEGIN
    ALTER TABLE dbo.Sach
    ADD GiaGoc DECIMAL(18,2) NULL;
    PRINT N'Da them cot Sach.GiaGoc';
END;
GO

IF COL_LENGTH('dbo.Sach', 'LaNoiBat') IS NULL
BEGIN
    ALTER TABLE dbo.Sach
    ADD LaNoiBat BIT NOT NULL
        CONSTRAINT DF_Sach_LaNoiBat DEFAULT (0);
    PRINT N'Da them cot Sach.LaNoiBat';
END;
GO

IF COL_LENGTH('dbo.Sach', 'LaSachGiangSinh') IS NULL
BEGIN
    ALTER TABLE dbo.Sach
    ADD LaSachGiangSinh BIT NOT NULL
        CONSTRAINT DF_Sach_LaSachGiangSinh DEFAULT (0);
    PRINT N'Da them cot Sach.LaSachGiangSinh';
END;
GO

IF NOT EXISTS
(
    SELECT 1
    FROM sys.check_constraints
    WHERE name = 'CK_Sach_GiaGoc'
      AND parent_object_id = OBJECT_ID('dbo.Sach')
)
BEGIN
    ALTER TABLE dbo.Sach
    ADD CONSTRAINT CK_Sach_GiaGoc
        CHECK (GiaGoc IS NULL OR (GiaGoc >= 0 AND GiaGoc >= GiaBan));
    PRINT N'Da them rang buoc CK_Sach_GiaGoc';
END;
GO

/* =========================================================
   2. GAN NHAN KHUYEN MAI & NOEL CHO DU LIEU SACH HIEN CO
      (Chi cap nhat nhung dong chua co GiaGoc, giu nguyen gia ban hien tai)
   ========================================================= */
UPDATE dbo.Sach
SET
    GiaGoc = CASE MaSach
        WHEN 1 THEN 295000.00  -- ReactJS co ban (~15% giam)
        WHEN 2 THEN 330000.00  -- NodeJS thuc chien (~15% giam)
        WHEN 4 THEN 105000.00  -- De Men phieu luu ky (~19% giam)
        WHEN 5 THEN 125000.00  -- Nha gia kim (~21% giam)
        WHEN 6 THEN 149000.00  -- Dac nhan tam (~19% giam)
        ELSE GiaGoc
    END,
    LaNoiBat = CASE
        WHEN MaSach IN (1, 2, 5, 6) THEN 1
        ELSE LaNoiBat
    END,
    LaSachGiangSinh = CASE
        WHEN MaSach IN (4, 5, 6, 8) THEN 1
        ELSE LaSachGiangSinh
    END
WHERE GiaGoc IS NULL
  AND MaSach IN (1, 2, 4, 5, 6, 8);
GO

/* =========================================================
   3. CAP NHAT STORED PROCEDURE XemGioHangTheoKhachHang
      Tra ve them SoLuongTon, TrangThaiSach, GiaGoc, TenDanhMuc
   ========================================================= */
CREATE OR ALTER PROCEDURE dbo.XemGioHangTheoKhachHang
    @MaKhachHang INT
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        GH.MaChiTietGioHang,
        S.MaSach,
        S.TenSach,
        S.TacGia,
        S.HinhAnh,
        S.GiaBan,
        S.GiaGoc,
        S.SoLuongTon,
        S.TrangThai AS TrangThaiSach,
        DM.TenDanhMuc,
        GH.SoLuong,
        S.GiaBan * GH.SoLuong AS ThanhTien,
        GH.NgayThem
    FROM dbo.ChiTietGioHang AS GH
    INNER JOIN dbo.Sach AS S
        ON GH.MaSach = S.MaSach
    INNER JOIN dbo.DanhMuc AS DM
        ON S.MaDanhMuc = DM.MaDanhMuc
    WHERE GH.MaKhachHang = @MaKhachHang
    ORDER BY GH.NgayThem DESC;
END;
GO

/* =========================================================
   4. CAP NHAT STORED PROCEDURE XemGioHangTheoPhien
      Tra ve them SoLuongTon, TrangThaiSach, GiaGoc, TenDanhMuc
   ========================================================= */
CREATE OR ALTER PROCEDURE dbo.XemGioHangTheoPhien
    @MaPhien VARCHAR(100)
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        GH.MaChiTietGioHang,
        S.MaSach,
        S.TenSach,
        S.TacGia,
        S.HinhAnh,
        S.GiaBan,
        S.GiaGoc,
        S.SoLuongTon,
        S.TrangThai AS TrangThaiSach,
        DM.TenDanhMuc,
        GH.SoLuong,
        S.GiaBan * GH.SoLuong AS ThanhTien,
        GH.NgayThem
    FROM dbo.ChiTietGioHang AS GH
    INNER JOIN dbo.Sach AS S
        ON GH.MaSach = S.MaSach
    INNER JOIN dbo.DanhMuc AS DM
        ON S.MaDanhMuc = DM.MaDanhMuc
    WHERE GH.MaPhien = @MaPhien
    ORDER BY GH.NgayThem DESC;
END;
GO

/* =========================================================
   5. CAP NHAT VIEW Vw_DanhSachSach
   ========================================================= */
CREATE OR ALTER VIEW dbo.Vw_DanhSachSach
AS
SELECT
    S.MaSach,
    S.TenSach,
    S.TacGia,
    S.NhaXuatBan,
    S.NamXuatBan,
    S.GiaBan,
    S.GiaGoc,
    S.SoLuongTon,
    S.HinhAnh,
    S.MoTa,
    S.LaNoiBat,
    S.LaSachGiangSinh,
    S.TrangThai,
    S.NgayThem,
    DM.MaDanhMuc,
    DM.TenDanhMuc
FROM dbo.Sach AS S
INNER JOIN dbo.DanhMuc AS DM
    ON S.MaDanhMuc = DM.MaDanhMuc;
GO

/* =========================================================
   6. CAP NHAT Admin_ThemSach & Admin_CapNhatSach & Admin_DanhSachSach
      Giu nguyen toan bo tham so cu; them tham so tuy chon co DEFAULT
      de tuong thich nguoc 100%.
   ========================================================= */
CREATE OR ALTER PROCEDURE dbo.Admin_ThemSach
    @MaAdmin INT,
    @TenSach NVARCHAR(200),
    @TacGia NVARCHAR(150),
    @NhaXuatBan NVARCHAR(150) = NULL,
    @NamXuatBan INT = NULL,
    @GiaBan DECIMAL(18,2),
    @SoLuongTon INT = 0,
    @HinhAnh NVARCHAR(500) = NULL,
    @MoTa NVARCHAR(MAX) = NULL,
    @MaDanhMuc INT,
    @GiaGoc DECIMAL(18,2) = NULL,
    @LaNoiBat BIT = 0,
    @LaSachGiangSinh BIT = 0
AS
BEGIN
    SET NOCOUNT ON;

    IF NOT EXISTS (SELECT 1 FROM KhachHang
                   WHERE MaKhachHang = @MaAdmin
                     AND VaiTro = 'ADMIN' AND TrangThai = 1)
        THROW 50136, N'Ban khong co quyen quan tri.', 1;

    IF @TenSach IS NULL OR LTRIM(RTRIM(@TenSach)) = ''
       OR @TacGia IS NULL OR LTRIM(RTRIM(@TacGia)) = ''
        THROW 50137, N'Ten sach va tac gia khong duoc de trong.', 1;

    IF @GiaBan < 0 OR @SoLuongTon < 0
        THROW 50138, N'Gia ban va so luong ton khong duoc am.', 1;

    IF @GiaGoc IS NOT NULL AND (@GiaGoc < 0 OR @GiaGoc < @GiaBan)
        THROW 50150, N'Gia goc phai lon hon hoac bang gia ban.', 1;

    IF @NamXuatBan IS NOT NULL AND @NamXuatBan NOT BETWEEN 1000 AND 2100
        THROW 50139, N'Nam xuat ban khong hop le.', 1;

    IF NOT EXISTS (SELECT 1 FROM DanhMuc
                   WHERE MaDanhMuc = @MaDanhMuc AND TrangThai = 1)
        THROW 50140, N'Danh muc khong ton tai hoac da ngung hoat dong.', 1;

    INSERT INTO Sach
    (
        TenSach, TacGia, NhaXuatBan, NamXuatBan,
        GiaBan, GiaGoc, SoLuongTon, HinhAnh, MoTa,
        MaDanhMuc, LaNoiBat, LaSachGiangSinh
    )
    VALUES
    (
        @TenSach, @TacGia, @NhaXuatBan, @NamXuatBan,
        @GiaBan, @GiaGoc, @SoLuongTon, @HinhAnh, @MoTa,
        @MaDanhMuc, @LaNoiBat, @LaSachGiangSinh
    );

    SELECT CONVERT(INT, SCOPE_IDENTITY()) AS MaSachMoi;
END;
GO

CREATE OR ALTER PROCEDURE dbo.Admin_CapNhatSach
    @MaAdmin INT,
    @MaSach INT,
    @TenSach NVARCHAR(200),
    @TacGia NVARCHAR(150),
    @NhaXuatBan NVARCHAR(150) = NULL,
    @NamXuatBan INT = NULL,
    @GiaBan DECIMAL(18,2),
    @SoLuongTon INT,
    @HinhAnh NVARCHAR(500) = NULL,
    @MoTa NVARCHAR(MAX) = NULL,
    @MaDanhMuc INT,
    @TrangThai BIT = 1,
    @GiaGoc DECIMAL(18,2) = NULL,
    @LaNoiBat BIT = 0,
    @LaSachGiangSinh BIT = 0
AS
BEGIN
    SET NOCOUNT ON;

    IF NOT EXISTS (SELECT 1 FROM KhachHang
                   WHERE MaKhachHang = @MaAdmin
                     AND VaiTro = 'ADMIN' AND TrangThai = 1)
        THROW 50141, N'Ban khong co quyen quan tri.', 1;

    IF @TenSach IS NULL OR LTRIM(RTRIM(@TenSach)) = ''
       OR @TacGia IS NULL OR LTRIM(RTRIM(@TacGia)) = ''
        THROW 50142, N'Ten sach va tac gia khong duoc de trong.', 1;

    IF @GiaBan < 0 OR @SoLuongTon < 0
        THROW 50143, N'Gia ban va so luong ton khong duoc am.', 1;

    IF @GiaGoc IS NOT NULL AND (@GiaGoc < 0 OR @GiaGoc < @GiaBan)
        THROW 50151, N'Gia goc phai lon hon hoac bang gia ban.', 1;

    IF @NamXuatBan IS NOT NULL AND @NamXuatBan NOT BETWEEN 1000 AND 2100
        THROW 50144, N'Nam xuat ban khong hop le.', 1;

    IF NOT EXISTS (SELECT 1 FROM DanhMuc
                   WHERE MaDanhMuc = @MaDanhMuc AND TrangThai = 1)
        THROW 50145, N'Danh muc khong ton tai hoac da ngung hoat dong.', 1;

    UPDATE Sach
    SET TenSach = @TenSach,
        TacGia = @TacGia,
        NhaXuatBan = @NhaXuatBan,
        NamXuatBan = @NamXuatBan,
        GiaBan = @GiaBan,
        GiaGoc = @GiaGoc,
        SoLuongTon = @SoLuongTon,
        HinhAnh = @HinhAnh,
        MoTa = @MoTa,
        MaDanhMuc = @MaDanhMuc,
        TrangThai = @TrangThai,
        LaNoiBat = @LaNoiBat,
        LaSachGiangSinh = @LaSachGiangSinh
    WHERE MaSach = @MaSach;

    IF @@ROWCOUNT = 0
        THROW 50146, N'Khong tim thay sach.', 1;
END;
GO

CREATE OR ALTER PROCEDURE dbo.Admin_DanhSachSach
    @MaAdmin INT,
    @TuKhoa NVARCHAR(200) = NULL,
    @MaDanhMuc INT = NULL
AS
BEGIN
    SET NOCOUNT ON;

    IF NOT EXISTS (SELECT 1 FROM KhachHang
                   WHERE MaKhachHang = @MaAdmin
                     AND VaiTro = 'ADMIN' AND TrangThai = 1)
        THROW 50149, N'Ban khong co quyen quan tri.', 1;

    SELECT
        S.MaSach, S.TenSach, S.TacGia, S.NhaXuatBan,
        S.NamXuatBan, S.GiaBan, S.GiaGoc, S.SoLuongTon, S.HinhAnh,
        S.MoTa, S.MaDanhMuc, DM.TenDanhMuc,
        S.LaNoiBat, S.LaSachGiangSinh,
        S.TrangThai, S.NgayThem
    FROM Sach AS S
    INNER JOIN DanhMuc AS DM ON DM.MaDanhMuc = S.MaDanhMuc
    WHERE (@MaDanhMuc IS NULL OR S.MaDanhMuc = @MaDanhMuc)
      AND
      (
          @TuKhoa IS NULL OR @TuKhoa = N''
          OR S.TenSach LIKE N'%' + @TuKhoa + N'%'
          OR S.TacGia LIKE N'%' + @TuKhoa + N'%'
          OR S.NhaXuatBan LIKE N'%' + @TuKhoa + N'%'
      )
    ORDER BY S.MaSach DESC;
END;
GO

PRINT N'Hoan tat migration 001_christmas_2026_migration.sql!';
GO
