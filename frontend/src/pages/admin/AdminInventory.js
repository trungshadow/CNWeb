import React, { useCallback, useEffect, useState } from "react";
import { Save, Search } from "lucide-react";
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

function AdminInventory() {
  const { showToast } = useToast();
  const [books, setBooks] = useState([]);
  const [stockDrafts, setStockDrafts] = useState({});
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, totalItems: 0 });
  const [keyword, setKeyword] = useState("");
  const [stockFilter, setStockFilter] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await adminApi.listBooks({
        page,
        limit: 10,
        keyword: keyword.trim() || undefined,
        stockFilter: stockFilter || undefined,
      });
      const list = res.books || [];
      setBooks(list);
      setPagination(res.pagination || { page: 1, totalPages: 1, totalItems: 0 });
      const drafts = {};
      list.forEach((b) => {
        drafts[b.maSach] = b.soLuongTon;
      });
      setStockDrafts(drafts);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, keyword, stockFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaveStock = async (book) => {
    const newQty = Number(stockDrafts[book.maSach]);
    if (!Number.isInteger(newQty) || newQty < 0) {
      showToast("Số lượng tồn kho phải là số nguyên không âm.", "warning");
      return;
    }

    setSavingId(book.maSach);
    try {
      await adminApi.updateStock(book.maSach, newQty);
      showToast(`Đã cập nhật tồn kho "${book.tenSach}" → ${newQty}.`);
      load();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setSavingId(null);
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
                placeholder="Tìm tên sách, tác giả..."
                value={keyword}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>
          <div className="col-md-4">
            <select
              className="form-select form-select-sm"
              value={stockFilter}
              onChange={(e) => {
                setStockFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Tất cả mức tồn kho</option>
              <option value="out">Hết hàng (0)</option>
              <option value="low">Sắp hết (1 – 10)</option>
              <option value="ok">Dồi dào (&gt; 10)</option>
            </select>
          </div>
          <div className="col-md-3 text-md-end small text-muted">
            Tổng: <strong>{pagination.totalItems}</strong> đầu sách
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
                  <th className="ps-3">Sách</th>
                  <th>Danh mục</th>
                  <th className="text-end">Giá bán</th>
                  <th className="text-center">Tình trạng</th>
                  <th className="pe-3 text-end" style={{ width: 220 }}>Điều chỉnh tồn kho</th>
                </tr>
              </thead>
              <tbody>
                {books.map((b) => (
                  <tr key={b.maSach}>
                    <td className="ps-3">
                      <div className="d-flex align-items-center gap-2">
                        <img
                          src={resolveBookImage(b.hinhAnh)}
                          alt={b.tenSach}
                          style={{ width: 34, height: 46, objectFit: "cover", borderRadius: 4 }}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = FALLBACK_BOOK_COVER;
                          }}
                        />
                        <div>
                          <div className="fw-bold">{b.tenSach}</div>
                          <div className="text-muted" style={{ fontSize: "0.75rem" }}>
                            {b.tacGia}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>{b.tenDanhMuc}</td>
                    <td className="text-end fw-semibold">{formatCurrency(b.giaBan)}</td>
                    <td className="text-center">
                      <StockBadge quantity={b.soLuongTon} />
                    </td>
                    <td className="pe-3">
                      <div className="d-flex justify-content-end gap-2">
                        <input
                          type="number"
                          min="0"
                          className="form-control form-control-sm text-center fw-bold"
                          style={{ width: 84 }}
                          value={stockDrafts[b.maSach] ?? b.soLuongTon}
                          onChange={(e) =>
                            setStockDrafts((prev) => ({
                              ...prev,
                              [b.maSach]: e.target.value,
                            }))
                          }
                        />
                        <button
                          className="btn btn-sm btn-xmas-green d-inline-flex align-items-center gap-1"
                          disabled={
                            savingId === b.maSach ||
                            Number(stockDrafts[b.maSach]) === b.soLuongTon
                          }
                          onClick={() => handleSaveStock(b)}
                        >
                          <Save size={14} />
                          <span>Lưu</span>
                        </button>
                      </div>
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

export default AdminInventory;
