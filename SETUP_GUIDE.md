# Hướng Dẫn Cài Đặt & Chạy CHRISTMAS BOOKSTORE 2026

## 1. Cấu trúc dự án

- `backend/` — REST API bằng **Node.js + Express 5 + mssql + bcryptjs + JWT**.
  - `sql/001_christmas_2026_migration.sql` — Migration an toàn (thêm `GiaGoc`, `LaNoiBat`, `LaSachGiangSinh`, cập nhật 2 SP giỏ hàng, `Vw_DanhSachSach`, `Admin_*Sach`).
  - `sql/002_update_bcrypt_passwords_template.sql` — Mẫu SQL cập nhật hash bcrypt cho 2 tài khoản sẵn có.
  - `scripts/hashPassword.js` — Tiện ích sinh chuỗi hash bcrypt từ terminal.
- `frontend/` — Giao diện **ReactJS + Bootstrap 5 + Lucide React + Axios** chủ đề **Christmas BookStore 2026**.
  - `public/images/` — Ảnh bìa sách nội bộ khớp đường dẫn `/images/*.jpg` trong bảng `Sach`.

---

## 2. Cấu hình SQL Server (Quan trọng)

Qua kiểm tra instance SQL Server trên `localhost`:
- Database `QuanLyBanSach` đã tồn tại và đang hoạt động (SQL Server 2025 Standard Developer Edition).
- Hiện tại máy đang ở chế độ **Windows Authentication Only (`IsIntegratedSecurityOnly = 1`)** và login `sa` đang bị vô hiệu hóa.

Driver `mssql` (`tedious`) sử dụng **SQL Server Authentication (`DB_USER` / `DB_PASSWORD`)**. Để kết nối ổn định:

1. Mở **SQL Server Management Studio (SSMS)** → kết nối tới `localhost`.
2. Chuột phải vào server → **Properties** → **Security** → chọn **SQL Server and Windows Authentication mode** → **OK**.
3. Khởi động lại service **SQL Server (MSSQLSERVER)** (Services → Restart).
4. Tạo SQL Login riêng cho ứng dụng (khuyến nghị thay vì dùng `sa`):

```sql
CREATE LOGIN bookstore_app WITH PASSWORD = 'MatKhauManhCuaBan!2026';
USE QuanLyBanSach;
CREATE USER bookstore_app FOR LOGIN bookstore_app;
ALTER ROLE db_datareader ADD MEMBER bookstore_app;
ALTER ROLE db_datawriter ADD MEMBER bookstore_app;
GRANT EXECUTE TO bookstore_app;
```

5. Sao chép `backend/.env.example` thành `backend/.env` và điền `DB_USER`, `DB_PASSWORD`, và một `JWT_SECRET` ngẫu nhiên dài ít nhất 32 ký tự:

```powershell
Copy-Item d:\CNWeb\BookStore\backend\.env.example d:\CNWeb\BookStore\backend\.env
```

---

## 3. Chạy Migration SQL Server (Không xóa dữ liệu)

Sau khi đã sao lưu database `QuanLyBanSach`, mở SSMS và chạy file:
- `d:\CNWeb\BookStore\backend\sql\001_christmas_2026_migration.sql`

Script này hoàn toàn **idempotent** (chạy nhiều lần vẫn an toàn) và **không xóa bất kỳ bảng hay bản ghi nào**.

---

## 4. Cập nhật mật khẩu bcrypt cho 2 tài khoản mẫu

Hai tài khoản hiện có trong bảng `KhachHang` (`admin` và `khachhang01`) hiện chưa lưu hash bcrypt. Backend **từ chối đăng nhập plaintext** để đảm bảo bảo mật.

Sinh hash bcrypt bằng lệnh:
```powershell
cd d:\CNWeb\BookStore\backend
node scripts/hashPassword.js "MatKhauAdminCuaBan123"
node scripts/hashPassword.js "MatKhauKhachHang123"
```

Sau đó mở `backend/sql/002_update_bcrypt_passwords_template.sql`, điền 2 hash vừa sinh và chạy trên database `QuanLyBanSach`.

---

## 5. Cài đặt & Khởi chạy

> Lưu ý trên Windows PowerShell: nếu `npm` bị chặn Execution Policy, hãy dùng `npm.cmd`.

### Chạy Backend (cổng 5000)
```powershell
cd d:\CNWeb\BookStore\backend
npm.cmd install
npm.cmd run dev
```
Kiểm tra kết nối: mở `http://localhost:5000/api/health`.

### Chạy Frontend (cổng 3000)
```powershell
cd d:\CNWeb\BookStore\frontend
npm.cmd install
npm.cmd start
```

- Trang khách hàng: `http://localhost:3000`
- Trang quản trị Admin: `http://localhost:3000/admin/login`

---

## 6. Ghi chú dọn dẹp (không tự động xóa để tôn trọng file cũ)

Trong dự án gốc có một số thư mục/file cũ không còn sử dụng mà bạn có thể xem xét tự xóa sau khi xác nhận:
- `backend/backend/` (thư mục rỗng)
- `frontend/src/services.js/` (thư mục cũ đặt tên trùng đuôi `.js`, đã thay bằng `frontend/src/services/api.js`)
- `frontend/src/data/books.js` (dữ liệu mẫu tĩnh cũ; frontend hiện lấy 100% dữ liệu từ SQL Server qua REST API)
