import React, { useCallback, useEffect, useState } from "react";
import { Edit2, Plus, Trash2, X } from "lucide-react";
import { adminApi } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import { formatDate, getErrorMessage } from "../../utils/formatters";
import { ErrorState, LoadingState } from "../../components/LoadingState";

function AdminCategories() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ tenDanhMuc: "", moTa: "", trangThai: true });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await adminApi.listCategories();
      setCategories(res.categories || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm({ tenDanhMuc: "", moTa: "", trangThai: true });
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditing(cat);
    setForm({
      tenDanhMuc: cat.tenDanhMuc,
      moTa: cat.moTa || "",
      trangThai: Boolean(cat.trangThai),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await adminApi.updateCategory(editing.maDanhMuc, form);
        showToast("Cập nhật danh mục thành công!");
      } else {
        await adminApi.createCategory(form);
        showToast("Thêm danh mục thành công!");
      }
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat) => {
    if (!window.confirm(`Ẩn danh mục "${cat.tenDanhMuc}"?`)) return;
    try {
      await adminApi.deleteCategory(cat.maDanhMuc);
      showToast("Đã ẩn danh mục.");
      load();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <span className="small text-muted">
          Tổng số <strong>{categories.length}</strong> danh mục
        </span>
        <button
          className="btn btn-sm btn-xmas-primary rounded-pill px-3 d-inline-flex align-items-center gap-1"
          onClick={openCreate}
        >
          <Plus size={15} />
          <span>Thêm danh mục</span>
        </button>
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="admin-table-card">
          <div className="table-responsive">
            <table className="table align-middle mb-0 small">
              <thead className="table-light">
                <tr>
                  <th className="ps-3">Mã</th>
                  <th>Tên danh mục</th>
                  <th>Mô tả</th>
                  <th className="text-center">Số sách</th>
                  <th className="text-center">Ngày tạo</th>
                  <th className="text-center">Trạng thái</th>
                  <th className="pe-3 text-end">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((cat) => (
                  <tr key={cat.maDanhMuc}>
                    <td className="ps-3 fw-bold">#{cat.maDanhMuc}</td>
                    <td className="fw-semibold">{cat.tenDanhMuc}</td>
                    <td className="text-muted">{cat.moTa || "—"}</td>
                    <td className="text-center">
                      <span className="badge bg-light text-dark border">
                        {cat.sachHoatDong} / {cat.tongSach}
                      </span>
                    </td>
                    <td className="text-center text-muted">{formatDate(cat.ngayTao)}</td>
                    <td className="text-center">
                      <span className={`badge ${cat.trangThai ? "bg-success-subtle text-success" : "bg-secondary-subtle text-secondary"}`}>
                        {cat.trangThai ? "Hoạt động" : "Đã ẩn"}
                      </span>
                    </td>
                    <td className="pe-3 text-end">
                      <div className="d-inline-flex gap-1">
                        <button
                          className="btn btn-sm btn-outline-primary p-1 px-2"
                          onClick={() => openEdit(cat)}
                        >
                          <Edit2 size={14} />
                        </button>
                        {cat.trangThai && (
                          <button
                            className="btn btn-sm btn-outline-danger p-1 px-2"
                            onClick={() => handleDelete(cat)}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true">
          <div className="admin-modal p-4" style={{ maxWidth: 480 }}>
            <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
              <h5 className="font-display fw-bold mb-0">
                {editing ? "Cập nhật danh mục" : "Thêm danh mục mới"}
              </h5>
              <button className="btn btn-sm border-0" onClick={() => setModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSave} className="small">
              <div className="mb-3">
                <label className="form-label fw-semibold">Tên danh mục *</label>
                <input
                  className="form-control"
                  value={form.tenDanhMuc}
                  onChange={(e) => setForm({ ...form, tenDanhMuc: e.target.value })}
                  required
                />
              </div>
              <div className="mb-3">
                <label className="form-label fw-semibold">Mô tả</label>
                <textarea
                  rows="3"
                  className="form-control"
                  value={form.moTa}
                  onChange={(e) => setForm({ ...form, moTa: e.target.value })}
                />
              </div>
              {editing && (
                <div className="form-check form-switch mb-3">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    id="catActive"
                    checked={form.trangThai}
                    onChange={(e) => setForm({ ...form, trangThai: e.target.checked })}
                  />
                  <label className="form-check-label" htmlFor="catActive">
                    Đang hoạt động
                  </label>
                </div>
              )}
              <div className="d-flex justify-content-end gap-2 mt-4">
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
                  {saving ? "Đang lưu..." : "Lưu"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminCategories;
