/*
    TEMPLATE CAP NHAT MAT KHAU BCRYPT CHO 2 TAI KHOAN MAU
    KHONG CHAY TU DONG. Chi chay sau khi da tao hash bcrypt bang lenh:
        cd backend
        node scripts/hashPassword.js "<mat_khau_cua_ban>"

    Hien tai, 2 dong trong bang KhachHang dang luu chuoi chua phai hash bcrypt.
    Backend YEU CAU hash bcrypt ($2a$/$2b$/$2y$) de bao mat tuyet doi.
*/
USE QuanLyBanSach;
GO

-- Thay '<BCRYPT_HASH_ADMIN>' bang chuoi hash thuc te sinh tu bcryptjs:
-- UPDATE dbo.KhachHang
-- SET MatKhau = '<BCRYPT_HASH_ADMIN>'
-- WHERE TenDangNhap = 'admin' AND VaiTro = 'ADMIN';

-- UPDATE dbo.KhachHang
-- SET MatKhau = '<BCRYPT_HASH_CUSTOMER>'
-- WHERE TenDangNhap = 'khachhang01' AND VaiTro = 'KHACHHANG';
GO
