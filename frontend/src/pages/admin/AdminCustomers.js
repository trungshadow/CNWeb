import React, { useCallback, useEffect, useState } from "react";
import { Lock, Search, Unlock } from "lucide-react";
import { adminApi } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { formatCurrency, formatDate, getErrorMessage } from "../../utils/formatters";
import Pagination from "../../components/Pagination";
import { ErrorState, LoadingState } from "../../components/LoadingState";

function AdminCustomers() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, totalItems: 0 });
  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await adminApi.listCustomers({
        page,
        limit: 10,
        keyword: keyword.trim() || undefined,
        status: statusFilter || undefined,
      });
      setCustomers(res.customers || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, totalItems: 0 });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, keyword, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleToggle = async (customer) => {
    const next = !customer.trangThai;
    const action = next ? "mở khóa" : "khóa";
    if (!window.confirm(`Bạn muốn ${action} tài khoản "${customer.hoTen}"?`)) return;
    try {
      await adminApi.toggleCustomerStatus(customer.maKhachHang, next);
      showToast(`Đã ${action} tài khoản thành công.`);
      load();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  return (
    <div>
      <div className="admin-table-card p-3 mb-3">
        <div className="row g-2 align-items-center">
          <div className="col-md-5">
            <div className="input-group input-group-sm">
              <span className="input-group-text bg-white"><Search size={14} /></span>
              <input
                type="search"
                className="form-control"
                placeholder="Tìm tên, email, tên đăng nhập, SĐT..."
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
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Tất cả trạng thái</option>
              <option value="1">Hoạt động</option>
              <option value="0">Đã khóa</option>
            </select>
          </div>
          <div className="col-md-4 text-md-end small text-muted">
            Tổng: <strong>{pagination.totalItems}</strong> tài khoản
          </div>
        </div>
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
                  <th className="ps-3">Tài khoản</th>
                  <th>Liên hệ</th>
                  <th className="text-center">Vai trò</th>
                  <th className="text-center">Số đơn</th>
                  <th className="text-end">Chi tiêu</th>
                  <th className="text-center">Ngày tạo</th>
                  <th className="text-center">Trạng thái</th>
                  <th className="pe-3 text-end">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.maKhachHang}>
                    <td className="ps-3">
                      <div className="fw-bold">{c.hoTen}</div>
                      <div className="text-muted" style={{ fontSize: "0.75rem" }}>
                        @{c.tenDangNhap} • #{c.maKhachHang}
                      </div>
                    </td>
                    <td>
                      <div>{c.email}</div>
                      <div className="text-muted" style={{ fontSize: "0.75rem" }}>
                        {c.soDienThoai || "—"}
                      </div>
                    </td>
                    <td className="text-center">
                      <span className={`badge ${c.vaiTro === "ADMIN" ? "bg-dark" : "bg-light text-dark border"}`}>
                        {c.vaiTro}
                      </span>
                    </td>
                    <td className="text-center fw-semibold">{c.soDonHang}</td>
                    <td className="text-end fw-bold" style={{ color: "var(--xmas-green)" }}>
                      {formatCurrency(c.tongChiTieu)}
                    </td>
                    <td className="text-center text-muted">{formatDate(c.ngayTao)}</td>
                    <td className="text-center">
                      <span className={`badge ${c.trangThai ? "bg-success-subtle text-success" : "bg-danger-subtle text-danger"}`}>
                        {c.trangThai ? "Hoạt động" : "Đã khóa"}
                      </span>
                    </td>
                    <td className="pe-3 text-end">
                      {c.maKhachHang !== user?.maKhachHang ? (
                        <button
                          className={`btn btn-sm py-1 px-2 d-inline-flex align-items-center gap-1 ${
                            c.trangThai ? "btn-outline-danger" : "btn-outline-success"
                          }`}
                          onClick={() => handleToggle(c)}
                        >
                          {c.trangThai ? <Lock size={13} /> : <Unlock size={13} />}
                          <span>{c.trangThai ? "Khóa" : "Mở"}</span>
                        </button>
                      ) : (
                        <span className="small text-muted">Đang dùng</span>
                      )}
                    </td>
                  </tr>
                ))}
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
    </div>
  );
}

export default AdminCustomers;
