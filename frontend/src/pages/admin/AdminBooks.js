import React, { useCallback, useEffect, useState } from "react";
import { Edit2, Plus, Search, Trash2, X, Gift } from "lucide-react";
import { adminApi } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import {
  FALLBACK_BOOK_COVER,
  formatCurrency,
  getErrorMessage,
  resolveBookImage,
} from "../../utils/formatters";
import Pagination from "../../components/Pagination";
import { StockBadge } from "../../components/StatusBadge";
import { ErrorState, LoadingState } from "../../components/LoadingState";

const EMPTY_FORM = {
  tenSach: "",
  tacGia: "",
  nhaXuatBan: "",
  namXuatBan: "",
  giaBan: "",
  giaGoc: "",
  soLuongTon: "0",
  hinhAnh: "",
  moTa: "",
  maDanhMuc: "",
  laNoiBat: false,
  laSachGiangSinh: false,
  trangThai: true,
};

function AdminBooks() {
  const { showToast } = useToast();
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [features, setFeatures] = useState({});
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, totalItems: 0 });
  const [keyword, setKeyword] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadCategories = useCallback(async () => {
    try {
      const res = await adminApi.listCategories();
      setCategories(res.categories || []);
    } catch {
      // silent
    }
  }, []);

  const loadBooks = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await adminApi.listBooks({
        page,
        limit: 8,
        keyword: keyword.trim() || undefined,
        categoryId: categoryId || undefined,
        status: statusFilter || undefined,
      });
      setBooks(res.books || []);
      setFeatures(res.schemaFeatures || {});
      setPagination(res.pagination || { page: 1, totalPages: 1, totalItems: 0 });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, keyword, categoryId, statusFilter]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    loadBooks();
  }, [loadBooks]);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      maDanhMuc: categories.find((c) => c.trangThai)?.maDanhMuc || "",
    });
    setModalOpen(true);
  };

  const openEdit = (book) => {
    setEditingId(book.maSach);
    setForm({
      tenSach: book.tenSach || "",
      tacGia: book.tacGia || "",
      nhaXuatBan: book.nhaXuatBan || "",
      namXuatBan: book.namXuatBan || "",
      giaBan: book.giaBan ?? "",
      giaGoc: book.giaGoc ?? "",
      soLuongTon: book.soLuongTon ?? 0,
      hinhAnh: book.hinhAnh || "",
      moTa: book.moTa || "",
      maDanhMuc: book.maDanhMuc || "",
      laNoiBat: Boolean(book.laNoiBat),
      laSachGiangSinh: Boolean(book.laSachGiangSinh),
      trangThai: Boolean(book.trangThai),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        namXuatBan: form.namXuatBan ? Number(form.namXuatBan) : null,
        giaBan: Number(form.giaBan),
        giaGoc: form.giaGoc !== "" ? Number(form.giaGoc) : null,
        soLuongTon: Number(form.soLuongTon),
        maDanhMuc: Number(form.maDanhMuc),
      };
      if (editingId) {
        await adminApi.updateBook(editingId, payload);
        showToast("Cập nhật sách thành công!");
      } else {
        await adminApi.createBook(payload);
        showToast("Thêm sách mới thành công!");
      }
      setModalOpen(false);
      loadBooks();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleSoftDelete = async (book) => {
    if (!window.confirm(`Ngừng bán (ẩn) cuốn "${book.tenSach}"?`)) return;
    try {
      await adminApi.deleteBook(book.maSach);
      showToast("Đã ngừng bán sách.");
      loadBooks();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  return (
    <div>
      <div className="admin-table-card p-3 mb-3">
        <div className="row g-2 align-items-center">
          <div className="col-md-4">
            <div className="input-group input-group-sm">
              <span className="input-group-text bg-white"><Search size={14} /></span>
              <input
                type="search"
                className="form-control"
                placeholder="Tìm tên sách, tác giả, NXB..."
                value={keyword}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>
          <div className="col-md-3">
            <select
              className="form-select form-select-sm"
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Tất cả danh mục</option>
              {categories.map((c) => (
                <option key={c.maDanhMuc} value={c.maDanhMuc}>
                  {c.tenDanhMuc}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <select
              className="form-select form-select-sm"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Mọi trạng thái</option>
              <option value="1">Đang bán</option>
              <option value="0">Ngừng bán</option>
            </select>
          </div>
          <div className="col-md-3 text-md-end">
            <button
              className="btn btn-sm btn-xmas-primary rounded-pill px-3 d-inline-flex align-items-center gap-1"
              onClick={openCreate}
            >
              <Plus size={15} />
              <span>Thêm sách mới</span>
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={loadBooks} />
      ) : (
        <div className="admin-table-card">
          <div className="table-responsive">
            <table className="table align-middle mb-0 small">
              <thead className="table-light">
                <tr>
                  <th className="ps-3">Sách</th>
                  <th>Danh mục</th>
                  <th className="text-end">Giá bán</th>
                  <th className="text-center">Tồn kho</th>
                  <th className="text-center">Nhãn Noel</th>
                  <th className="text-center">Trạng thái</th>
                  <th className="pe-3 text-end">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {books.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center py-4 text-muted">
                      Không có sách nào khớp bộ lọc.
                    </td>
                  </tr>
                ) : (
                  books.map((b) => (
                    <tr key={b.maSach}>
                      <td className="ps-3">
                        <div className="d-flex align-items-center gap-2">
                          <img
                            src={resolveBookImage(b.hinhAnh)}
                            alt={b.tenSach}
                            style={{ width: 38, height: 50, objectFit: "cover", borderRadius: 4 }}
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = FALLBACK_BOOK_COVER;
                            }}
                          />
                          <div>
                            <div className="fw-bold">{b.tenSach}</div>
                            <div className="text-muted" style={{ fontSize: "0.75rem" }}>
                              #{b.maSach} • {b.tacGia}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>{b.tenDanhMuc}</td>
                      <td className="text-end">
                        <div className="fw-bold" style={{ color: "var(--xmas-red)" }}>
                          {formatCurrency(b.giaBan)}
                        </div>
                        {b.giaGoc && b.giaGoc > b.giaBan && (
                          <div className="xmas-price-old">{formatCurrency(b.giaGoc)}</div>
                        )}
                      </td>
                      <td className="text-center">
                        <StockBadge quantity={b.soLuongTon} />
                      </td>
                      <td className="text-center">
                        <div className="d-inline-flex gap-1 flex-wrap justify-content-center">
                          {b.laNoiBat && <span className="badge bg-warning text-dark">Nổi bật</span>}
                          {b.laSachGiangSinh && (
                            <span className="badge bg-success d-inline-flex align-items-center gap-1">
                              <Gift size={10} /> Noel
                            </span>
                          )}
                          {!b.laNoiBat && !b.laSachGiangSinh && <span className="text-muted">—</span>}
                        </div>
                      </td>
                      <td className="text-center">
                        <span className={`badge ${b.trangThai ? "bg-success-subtle text-success" : "bg-secondary-subtle text-secondary"}`}>
                          {b.trangThai ? "Đang bán" : "Đã ẩn"}
                        </span>
                      </td>
                      <td className="pe-3 text-end">
                        <div className="d-inline-flex gap-1">
                          <button
                            className="btn btn-sm btn-outline-primary p-1 px-2"
                            onClick={() => openEdit(b)}
                            title="Sửa sách"
                          >
                            <Edit2 size={14} />
                          </button>
                          {b.trangThai && (
                            <button
                              className="btn btn-sm btn-outline-danger p-1 px-2"
                              onClick={() => handleSoftDelete(b)}
                              title="Ngừng bán"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="p-3 border-top">
            <Pagination
              currentPage={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={setPage}
            />
          </div>
        </div>
      )}

      {/* MODAL ADD/EDIT */}
      {modalOpen && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true">
          <div className="admin-modal p-4">
            <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
              <h5 className="font-display fw-bold mb-0">
                {editingId ? `Cập nhật sách #${editingId}` : "Thêm sách mới"}
              </h5>
              <button className="btn btn-sm border-0" onClick={() => setModalOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="row g-3 small">
                <div className="col-md-8">
                  <label className="form-label fw-semibold">Tên sách *</label>
                  <input
                    className="form-control"
                    value={form.tenSach}
                    onChange={(e) => setForm({ ...form, tenSach: e.target.value })}
                    required
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label fw-semibold">Danh mục *</label>
                  <select
                    className="form-select"
                    value={form.maDanhMuc}
                    onChange={(e) => setForm({ ...form, maDanhMuc: e.target.value })}
                    required
                  >
                    <option value="">-- Chọn danh mục --</option>
                    {categories
                      .filter((c) => c.trangThai || Number(c.maDanhMuc) === Number(form.maDanhMuc))
                      .map((c) => (
                        <option key={c.maDanhMuc} value={c.maDanhMuc}>
                          {c.tenDanhMuc}
                        </option>
                      ))}
                  </select>
                </div>
                <div className="col-md-4">
                  <label className="form-label fw-semibold">Tác giả *</label>
                  <input
                    className="form-control"
                    value={form.tacGia}
                    onChange={(e) => setForm({ ...form, tacGia: e.target.value })}
                    required
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label fw-semibold">Nhà xuất bản</label>
                  <input
                    className="form-control"
                    value={form.nhaXuatBan}
                    onChange={(e) => setForm({ ...form, nhaXuatBan: e.target.value })}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label fw-semibold">Năm xuất bản</label>
                  <input
                    type="number"
                    min="1000"
                    max="2100"
                    className="form-control"
                    value={form.namXuatBan}
                    onChange={(e) => setForm({ ...form, namXuatBan: e.target.value })}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label fw-semibold">Giá bán (₫) *</label>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    value={form.giaBan}
                    onChange={(e) => setForm({ ...form, giaBan: e.target.value })}
                    required
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label fw-semibold">
                    Giá gốc (₫) {!features.hasGiaGoc && <span className="text-muted">(cần migration)</span>}
                  </label>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    value={form.giaGoc}
                    disabled={!features.hasGiaGoc}
                    onChange={(e) => setForm({ ...form, giaGoc: e.target.value })}
                    placeholder="Để trống nếu không giảm"
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label fw-semibold">Số lượng tồn *</label>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    value={form.soLuongTon}
                    onChange={(e) => setForm({ ...form, soLuongTon: e.target.value })}
                    required
                  />
                </div>
                <div className="col-12">
                  <label className="form-label fw-semibold">Đường dẫn hình ảnh</label>
                  <input
                    className="form-control"
                    placeholder="/images/ten-sach.jpg hoặc https://..."
                    value={form.hinhAnh}
                    onChange={(e) => setForm({ ...form, hinhAnh: e.target.value })}
                  />
                </div>
                <div className="col-12">
                  <label className="form-label fw-semibold">Mô tả</label>
                  <textarea
                    rows="3"
                    className="form-control"
                    value={form.moTa}
                    onChange={(e) => setForm({ ...form, moTa: e.target.value })}
                  />
                </div>
                <div className="col-12 d-flex flex-wrap gap-4 pt-1">
                  {features.hasLaNoiBat && (
                    <div className="form-check form-switch">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id="chkFeatured"
                        checked={form.laNoiBat}
                        onChange={(e) => setForm({ ...form, laNoiBat: e.target.checked })}
                      />
                      <label className="form-check-label" htmlFor="chkFeatured">
                        Sách nổi bật
                      </label>
                    </div>
                  )}
                  {features.hasLaSachGiangSinh && (
                    <div className="form-check form-switch">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id="chkXmas"
                        checked={form.laSachGiangSinh}
                        onChange={(e) => setForm({ ...form, laSachGiangSinh: e.target.checked })}
                      />
                      <label className="form-check-label" htmlFor="chkXmas">
                        Quà tặng Giáng sinh 2026
                      </label>
                    </div>
                  )}
                  {editingId && (
                    <div className="form-check form-switch">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id="chkActive"
                        checked={form.trangThai}
                        onChange={(e) => setForm({ ...form, trangThai: e.target.checked })}
                      />
                      <label className="form-check-label" htmlFor="chkActive">
                        Đang bán
                      </label>
                    </div>
                  )}
                </div>
              </div>

              <div className="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
                <button
                  type="button"
                  className="btn btn-outline-secondary rounded-pill px-4"
                  onClick={() => setModalOpen(false)}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="btn btn-xmas-green rounded-pill px-4"
                  disabled={saving}
                >
                  {saving ? "Đang lưu..." : editingId ? "Lưu thay đổi" : "Thêm sách"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminBooks;
