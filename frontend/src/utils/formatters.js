export const formatCurrency = (amount) => {
  const num = Number(amount || 0);
  return num.toLocaleString("vi-VN") + " ₫";
};

export const formatDate = (dateValue, withTime = false) => {
  if (!dateValue) return "—";
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return "—";
  const options = withTime
    ? {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }
    : {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      };
  return d.toLocaleDateString("vi-VN", options);
};

// Ánh xạ chính xác các giá trị CHECK constraint trong SQL Server (CK_DonHang_TrangThai)
export const ORDER_STATUS_META = {
  "Cho xac nhan": {
    label: "Chờ xác nhận",
    badgeClass: "bg-warning text-dark",
    nextAllowed: ["Da xac nhan", "Da huy"],
    step: 0,
  },
  "Da xac nhan": {
    label: "Đã xác nhận",
    badgeClass: "bg-info text-dark",
    nextAllowed: ["Dang giao"],
    step: 1,
  },
  "Dang giao": {
    label: "Đang giao hàng",
    badgeClass: "bg-primary text-white",
    nextAllowed: ["Da giao"],
    step: 2,
  },
  "Da giao": {
    label: "Đã giao",
    badgeClass: "bg-success text-white",
    nextAllowed: [],
    step: 3,
  },
  "Da huy": {
    label: "Đã hủy",
    badgeClass: "bg-danger text-white",
    nextAllowed: [],
    step: -1,
  },
};

export const getOrderStatusMeta = (status) =>
  ORDER_STATUS_META[status] || {
    label: status || "Không rõ",
    badgeClass: "bg-secondary text-white",
    nextAllowed: [],
    step: 0,
  };

export const FALLBACK_BOOK_COVER = "/images/fallback-book.svg";

export const resolveBookImage = (src) => {
  if (!src || !String(src).trim()) return FALLBACK_BOOK_COVER;
  return src;
};

export const getErrorMessage = (error, fallback = "Đã có lỗi xảy ra. Vui lòng thử lại.") => {
  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
};
