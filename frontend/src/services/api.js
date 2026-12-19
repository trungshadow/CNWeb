import axios from "axios";

const API_BASE_URL =
  process.env.REACT_APP_API_URL || "http://localhost:5000/api";

const TOKEN_KEY = "cbs_auth_token";
const SESSION_KEY = "cbs_guest_session_id";

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || null;
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function getOrCreateGuestSessionId() {
  let id = localStorage.getItem(SESSION_KEY);
  if (!id || id.length < 8) {
    const randomPart = Math.random().toString(36).slice(2, 12);
    id = `cbs_${Date.now()}_${randomPart}`;
    localStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

export function clearGuestSessionId() {
  localStorage.removeItem(SESSION_KEY);
}

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  config.headers["X-Session-Id"] = getOrCreateGuestSessionId();
  return config;
});

// ==================== AUTH ====================
export const authApi = {
  register: (payload) => api.post("/auth/register", payload).then((r) => r.data),
  login: (payload) => api.post("/auth/login", payload).then((r) => r.data),
  getMe: () => api.get("/auth/me").then((r) => r.data),
  updateProfile: (payload) => api.put("/auth/profile", payload).then((r) => r.data),
  changePassword: (payload) =>
    api.put("/auth/change-password", payload).then((r) => r.data),
};

// ==================== CATALOG ====================
export const catalogApi = {
  getHomeSections: () => api.get("/books/home-sections").then((r) => r.data),
  getBooks: (params) => api.get("/books", { params }).then((r) => r.data),
  getBookById: (id) => api.get(`/books/${id}`).then((r) => r.data),
  getCategories: () => api.get("/categories").then((r) => r.data),
};

// ==================== CART (DB-BACKED) ====================
export const cartApi = {
  getCart: () => api.get("/cart").then((r) => r.data),
  addItem: (maSach, soLuong = 1) =>
    api.post("/cart/items", { maSach, soLuong }).then((r) => r.data),
  updateItem: (cartItemId, soLuong) =>
    api.put(`/cart/items/${cartItemId}`, { soLuong }).then((r) => r.data),
  removeItem: (cartItemId) =>
    api.delete(`/cart/items/${cartItemId}`).then((r) => r.data),
  clearCart: () => api.delete("/cart/clear").then((r) => r.data),
};

// ==================== ORDERS ====================
export const orderApi = {
  createOrder: (payload) => api.post("/orders", payload).then((r) => r.data),
  getMyOrders: () => api.get("/orders/my").then((r) => r.data),
  getOrderDetail: (id) => api.get(`/orders/${id}`).then((r) => r.data),
  cancelOrder: (id) => api.post(`/orders/${id}/cancel`).then((r) => r.data),
};

// ==================== ADMIN ====================
export const adminApi = {
  getStats: () => api.get("/admin/stats").then((r) => r.data),

  listBooks: (params) => api.get("/admin/books", { params }).then((r) => r.data),
  createBook: (payload) => api.post("/admin/books", payload).then((r) => r.data),
  updateBook: (id, payload) =>
    api.put(`/admin/books/${id}`, payload).then((r) => r.data),
  deleteBook: (id) => api.delete(`/admin/books/${id}`).then((r) => r.data),
  updateStock: (id, soLuongTon) =>
    api.patch(`/admin/books/${id}/stock`, { soLuongTon }).then((r) => r.data),

  listCategories: () => api.get("/admin/categories").then((r) => r.data),
  createCategory: (payload) =>
    api.post("/admin/categories", payload).then((r) => r.data),
  updateCategory: (id, payload) =>
    api.put(`/admin/categories/${id}`, payload).then((r) => r.data),
  deleteCategory: (id) =>
    api.delete(`/admin/categories/${id}`).then((r) => r.data),

  listOrders: (params) => api.get("/admin/orders", { params }).then((r) => r.data),
  getOrderDetail: (id) => api.get(`/admin/orders/${id}`).then((r) => r.data),
  updateOrderStatus: (id, trangThaiMoi) =>
    api.patch(`/admin/orders/${id}/status`, { trangThaiMoi }).then((r) => r.data),

  listCustomers: (params) =>
    api.get("/admin/customers", { params }).then((r) => r.data),
  toggleCustomerStatus: (id, trangThai) =>
    api.patch(`/admin/customers/${id}/status`, { trangThai }).then((r) => r.data),
};

export default api;
