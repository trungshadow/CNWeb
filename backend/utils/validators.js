const VALID_ORDER_STATUSES = [
  "Cho xac nhan",
  "Da xac nhan",
  "Dang giao",
  "Da giao",
  "Da huy",
];

const ALLOWED_ORDER_TRANSITIONS = {
  "Cho xac nhan": ["Da xac nhan", "Da huy"],
  "Da xac nhan": ["Dang giao"],
  "Dang giao": ["Da giao"],
  "Da giao": [],
  "Da huy": [],
};

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
}

function isValidUsername(username) {
  return /^[a-zA-Z0-9._-]{3,50}$/.test(String(username || "").trim());
}

function isValidPhone(phone) {
  return /^[0-9+\-\s]{8,15}$/.test(String(phone || "").trim());
}

function isValidSessionId(sessionId) {
  return /^[a-zA-Z0-9_-]{8,100}$/.test(String(sessionId || "").trim());
}

function toPositiveInt(value, fallback = null) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) return fallback;
  return num;
}

function toNonNegativeNumber(value, fallback = null) {
  if (value === undefined || value === null || value === "") return fallback;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return fallback;
  return num;
}

function sanitizeImageUrl(url) {
  if (!url) return null;
  const trimmed = String(url).trim();
  if (!trimmed) return null;
  // Allow relative paths (/images/...) or http/https URLs only
  if (
    trimmed.startsWith("/") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://")
  ) {
    return trimmed;
  }
  return null;
}

function isBcryptHash(value) {
  return /^\$2[aby]\$\d{2}\$.{53}$/.test(String(value || ""));
}

module.exports = {
  VALID_ORDER_STATUSES,
  ALLOWED_ORDER_TRANSITIONS,
  isValidEmail,
  isValidUsername,
  isValidPhone,
  isValidSessionId,
  toPositiveInt,
  toNonNegativeNumber,
  sanitizeImageUrl,
  isBcryptHash,
};
