const sql = require("mssql");
require("dotenv").config();

const parseBoolean = (value, defaultValue = false) => {
  if (value === undefined || value === null || value === "") return defaultValue;
  return String(value).toLowerCase() === "true";
};

const hasDbCredentials = Boolean(
  process.env.DB_USER &&
  process.env.DB_USER !== "YOUR_SQL_LOGIN" &&
  process.env.DB_PASSWORD &&
  process.env.DB_PASSWORD !== "YOUR_SQL_PASSWORD"
);

const dbConfig = {
  server: process.env.DB_SERVER || "localhost",
  database: process.env.DB_DATABASE || "QuanLyBanSach",
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_INSTANCE ? undefined : Number(process.env.DB_PORT || 1433),
  options: {
    encrypt: parseBoolean(process.env.DB_ENCRYPT, false),
    trustServerCertificate: parseBoolean(process.env.DB_TRUST_SERVER_CERTIFICATE, true),
    instanceName: process.env.DB_INSTANCE || undefined,
    enableArithAbort: true,
  },
  pool: {
    max: 15,
    min: 0,
    idleTimeoutMillis: 30000,
  },
  requestTimeout: 20000,
  connectionTimeout: 10000,
};

let poolPromise = null;
let schemaFeaturesCache = null;

async function getPool() {
  if (!hasDbCredentials) {
    const err = new Error(
      "Chưa cấu hình DB_USER / DB_PASSWORD trong backend/.env. Vui lòng xem backend/.env.example."
    );
    err.statusCode = 503;
    throw err;
  }

  if (!poolPromise) {
    poolPromise = new sql.ConnectionPool(dbConfig)
      .connect()
      .then((pool) => {
        console.log(
          `[DB] Đã kết nối SQL Server: ${dbConfig.server}/${dbConfig.database}`
        );
        return pool;
      })
      .catch((err) => {
        poolPromise = null;
        throw err;
      });
  }

  return poolPromise;
}

/**
 * Kiểm tra các cột mở rộng của migration 001 (GiaGoc, LaNoiBat, LaSachGiangSinh)
 * để backend hoạt động an toàn cả trước và sau khi chạy migration.
 */
async function getSchemaFeatures() {
  if (schemaFeaturesCache) return schemaFeaturesCache;

  const pool = await getPool();
  const result = await pool.request().query(`
    SELECT
      CASE WHEN COL_LENGTH('dbo.Sach', 'GiaGoc') IS NOT NULL THEN 1 ELSE 0 END AS hasGiaGoc,
      CASE WHEN COL_LENGTH('dbo.Sach', 'LaNoiBat') IS NOT NULL THEN 1 ELSE 0 END AS hasLaNoiBat,
      CASE WHEN COL_LENGTH('dbo.Sach', 'LaSachGiangSinh') IS NOT NULL THEN 1 ELSE 0 END AS hasLaSachGiangSinh
  `);

  const row = result.recordset[0] || {};
  schemaFeaturesCache = {
    hasGiaGoc: Boolean(row.hasGiaGoc),
    hasLaNoiBat: Boolean(row.hasLaNoiBat),
    hasLaSachGiangSinh: Boolean(row.hasLaSachGiangSinh),
  };

  return schemaFeaturesCache;
}

function resetSchemaFeaturesCache() {
  schemaFeaturesCache = null;
}

/**
 * Chuyển đổi mã lỗi THROW từ Stored Procedure (50001-50199) và ràng buộc SQL Server
 * thành HTTP status code và thông báo tiếng Việt rõ ràng.
 */
function mapSqlError(err) {
  const num = err?.number || err?.originalError?.info?.number;
  const rawMessage = err?.originalError?.info?.message || err?.message || "";

  const statusBySqlError = {
    50102: 403,
    50112: 403,
    50117: 404,
    50118: 403,
    50119: 400,
    50121: 403,
    50123: 404,
    50125: 403,
    50127: 409,
    50128: 403,
    50130: 409,
    50131: 404,
    50132: 403,
    50133: 404,
    50134: 409,
    50135: 403,
    50136: 403,
    50140: 400,
    50141: 403,
    50145: 400,
    50146: 404,
    50147: 403,
    50148: 404,
    50149: 403,
  };

  const vietnameseMessages = {
    50001: "Mã phiên giỏ hàng không hợp lệ.",
    50002: "Số lượng sách phải lớn hơn 0.",
    50003: "Sách không tồn tại hoặc đã ngừng bán.",
    50004: "Số lượng sách trong kho không đủ.",
    50005: "Tổng số lượng trong giỏ vượt quá số lượng tồn kho.",
    50006: "Tài khoản khách hàng không tồn tại hoặc đã bị khóa.",
    50007: "Số lượng sách phải lớn hơn 0.",
    50008: "Sách không tồn tại hoặc đã ngừng bán.",
    50009: "Tổng số lượng trong giỏ vượt quá số lượng tồn kho.",
    50010: "Số lượng sách trong kho không đủ.",
    50101: "Mã phiên giỏ hàng không được để trống.",
    50102: "Tài khoản khách hàng không hợp lệ.",
    50103: "Một số sách trong giỏ hàng khách vượt quá tồn kho hoặc đã ngừng bán.",
    50104: "Thiếu thông tin chủ sở hữu giỏ hàng.",
    50105: "Không tìm thấy sản phẩm trong giỏ hàng của bạn.",
    50106: "Số lượng phải lớn hơn 0.",
    50107: "Thiếu thông tin chủ sở hữu giỏ hàng.",
    50108: "Không tìm thấy sản phẩm, sách đã ngừng bán hoặc vượt quá tồn kho.",
    50109: "Họ tên người nhận không được để trống.",
    50110: "Số điện thoại người nhận không được để trống.",
    50111: "Địa chỉ nhận hàng không được để trống.",
    50112: "Chỉ tài khoản khách hàng đang hoạt động mới có thể đặt hàng.",
    50113: "Giỏ hàng của bạn đang trống.",
    50114: "Có sách không đủ số lượng tồn kho hoặc đã ngừng bán.",
    50115: "Tổng tiền đơn hàng không hợp lệ.",
    50116: "Không thể cập nhật tồn kho. Vui lòng thử lại.",
    50117: "Đơn hàng không tồn tại hoặc không thuộc về bạn.",
    50118: "Bạn không có quyền quản trị.",
    50119: "Chỉ có thể hủy đơn hàng của bạn khi đang ở trạng thái Chờ xác nhận.",
    50120: "Không thể cập nhật trạng thái đơn hàng.",
    50121: "Bạn không có quyền quản trị.",
    50122: "Trạng thái đơn hàng mới không hợp lệ.",
    50123: "Không tìm thấy đơn hàng.",
    50124: "Không thể chuyển từ trạng thái hiện tại sang trạng thái mới.",
    50125: "Bạn không có quyền quản trị.",
    50126: "Tên danh mục không được để trống.",
    50127: "Tên danh mục đã tồn tại.",
    50128: "Bạn không có quyền quản trị.",
    50129: "Tên danh mục không được để trống.",
    50130: "Tên danh mục đã được sử dụng.",
    50131: "Không tìm thấy danh mục.",
    50132: "Bạn không có quyền quản trị.",
    50133: "Không tìm thấy danh mục.",
    50134: "Danh mục đang có sách hoạt động. Vui lòng chuyển hoặc ẩn sách trước.",
    50135: "Bạn không có quyền quản trị.",
    50136: "Bạn không có quyền quản trị.",
    50137: "Tên sách và tác giả không được để trống.",
    50138: "Giá bán và số lượng tồn không được âm.",
    50139: "Năm xuất bản không hợp lệ (1000–2100).",
    50140: "Danh mục không tồn tại hoặc đã ngừng hoạt động.",
    50141: "Bạn không có quyền quản trị.",
    50142: "Tên sách và tác giả không được để trống.",
    50143: "Giá bán và số lượng tồn không được âm.",
    50144: "Năm xuất bản không hợp lệ (1000–2100).",
    50145: "Danh mục không tồn tại hoặc đã ngừng hoạt động.",
    50146: "Không tìm thấy sách.",
    50147: "Bạn không có quyền quản trị.",
    50148: "Không tìm thấy sách.",
    50149: "Bạn không có quyền quản trị.",
    50150: "Giá gốc phải lớn hơn hoặc bằng giá bán.",
    50151: "Giá gốc phải lớn hơn hoặc bằng giá bán.",
  };

  if (num >= 50000 && num <= 50199) {
    return {
      statusCode: statusBySqlError[num] || 400,
      message: vietnameseMessages[num] || rawMessage || "Dữ liệu không hợp lệ.",
    };
  }

  // Unique constraint violations
  if (num === 2601 || num === 2627) {
    return {
      statusCode: 409,
      message: "Dữ liệu bị trùng lặp (email, tên đăng nhập hoặc tên danh mục đã tồn tại).",
    };
  }

  // Check constraint violation
  if (num === 547) {
    return {
      statusCode: 400,
      message: "Dữ liệu vi phạm ràng buộc toàn vẹn cơ sở dữ liệu.",
    };
  }

  if (err?.statusCode) {
    return { statusCode: err.statusCode, message: err.message };
  }

  return {
    statusCode: 500,
    message: "Lỗi máy chủ nội bộ. Vui lòng thử lại sau.",
  };
}

module.exports = {
  sql,
  getPool,
  getSchemaFeatures,
  resetSchemaFeaturesCache,
  mapSqlError,
  hasDbCredentials,
};
