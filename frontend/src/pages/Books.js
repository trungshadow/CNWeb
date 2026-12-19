import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Filter, Gift, RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { catalogApi } from "../services/api";
import { getErrorMessage } from "../utils/formatters";
import BookCard from "../components/BookCard";
import Pagination from "../components/Pagination";
import { EmptyState, ErrorState, LoadingState } from "../components/LoadingState";

const COLLECTION_TITLES = {
  featured: {
    title: "Sách Nổi Bật",
    subtitle: "Những đầu sách được tuyển chọn đặc biệt bởi Christmas BookStore 2026.",
  },
  bestseller: {
    title: "Sách Bán Chạy",
    subtitle: "Top những tựa sách được độc giả tin chọn nhiều nhất.",
  },
  christmas: {
    title: "Bộ Sưu Tập Giáng Sinh 2026",
    subtitle: "Gợi ý quà tặng sách ý nghĩa, ấm áp cho mùa lễ hội cuối năm.",
  },
  discount: {
    title: "Sách Đang Giảm Giá",
    subtitle: "Ưu đãi đặc biệt mùa Noel 2026 – Số lượng có hạn.",
  },
};

function Books() {
  const [searchParams, setSearchParams] = useSearchParams();

  const keywordParam = searchParams.get("keyword") || "";
  const categoryIdParam = searchParams.get("categoryId") || "";
  const collectionParam = searchParams.get("collection") || "";
  const sortParam = searchParams.get("sort") || (collectionParam === "bestseller" ? "bestseller" : collectionParam === "discount" ? "discount" : "newest");
  const minPriceParam = searchParams.get("minPrice") || "";
  const maxPriceParam = searchParams.get("maxPrice") || "";
  const inStockParam = searchParams.get("inStockOnly") === "true";
  const pageParam = Math.max(1, Number(searchParams.get("page") || 1));

  const [keywordInput, setKeywordInput] = useState(keywordParam);
  const [categories, setCategories] = useState([]);
  const [books, setBooks] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 8, totalItems: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setKeywordInput(keywordParam);
  }, [keywordParam]);

  useEffect(() => {
    catalogApi
      .getCategories()
      .then((res) => setCategories(res.categories || []))
      .catch(() => {});
  }, []);

  const updateParams = (patch) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([key, value]) => {
      if (value === "" || value === null || value === undefined || value === false) {
        next.delete(key);
      } else {
        next.set(key, String(value));
      }
    });
    if (!("page" in patch)) {
      next.set("page", "1");
    }
    setSearchParams(next);
  };

  const fetchBooks = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await catalogApi.getBooks({
        page: pageParam,
        limit: 8,
        keyword: keywordParam || undefined,
        categoryId: categoryIdParam || undefined,
        collection: collectionParam || undefined,
        sort: sortParam || undefined,
        minPrice: minPriceParam || undefined,
        maxPrice: maxPriceParam || undefined,
        inStockOnly: inStockParam ? "true" : undefined,
      });
      setBooks(res.books || []);
      setPagination(res.pagination || { page: 1, limit: 8, totalItems: 0, totalPages: 1 });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [
    pageParam,
    keywordParam,
    categoryIdParam,
    collectionParam,
    sortParam,
    minPriceParam,
    maxPriceParam,
    inStockParam,
  ]);

  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateParams({ keyword: keywordInput.trim() });
  };

  const handleReset = () => {
    setKeywordInput("");
    setSearchParams({});
  };

  const bannerMeta = COLLECTION_TITLES[collectionParam] || {
    title: "Tất Cả Sách",
    subtitle: "Tìm kiếm, lọc theo thể loại, mức giá và khám phá kho sách Christmas BookStore 2026.",
  };

  return (
    <div>
      <section className="xmas-page-banner">
        <div className="container">
          <div className="d-flex align-items-center gap-2 small text-uppercase fw-bold mb-1" style={{ color: "var(--xmas-gold-light)", letterSpacing: "0.1em" }}>
            <Gift size={14} />
            Christmas BookStore 2026
          </div>
          <h1 className="font-display fw-bold mb-1">{bannerMeta.title}</h1>
          <p className="mb-0 opacity-85">{bannerMeta.subtitle}</p>
        </div>
      </section>

      <div className="container pb-5">
        <div className="xmas-card p-3 p-md-4 mb-4">
          <form onSubmit={handleSearchSubmit} className="row g-3 align-items-end">
            <div className="col-lg-4 col-md-6">
              <label className="form-label small fw-semibold mb-1">Tìm kiếm</label>
              <div className="input-group">
                <span className="input-group-text bg-white">
                  <Search size={16} className="text-muted" />
                </span>
                <input
                  type="search"
                  className="form-control"
                  placeholder="Tên sách, tác giả, nhà xuất bản..."
                  value={keywordInput}
                  onChange={(e) => setKeywordInput(e.target.value)}
                />
                <button className="btn btn-xmas-green" type="submit">
                  Tìm
                </button>
              </div>
            </div>

            <div className="col-lg-2 col-md-3 col-6">
              <label className="form-label small fw-semibold mb-1">Danh mục</label>
              <select
                className="form-select"
                value={categoryIdParam}
                onChange={(e) => updateParams({ categoryId: e.target.value })}
              >
                <option value="">Tất cả</option>
                {categories.map((cat) => (
                  <option key={cat.maDanhMuc} value={cat.maDanhMuc}>
                    {cat.tenDanhMuc} ({cat.soLuongSach})
                  </option>
                ))}
              </select>
            </div>

            <div className="col-lg-2 col-md-3 col-6">
              <label className="form-label small fw-semibold mb-1">Bộ sưu tập</label>
              <select
                className="form-select"
                value={collectionParam}
                onChange={(e) => updateParams({ collection: e.target.value })}
              >
                <option value="">Tất cả</option>
                <option value="christmas">Giáng sinh 2026</option>
                <option value="featured">Nổi bật</option>
                <option value="bestseller">Bán chạy</option>
                <option value="discount">Đang giảm giá</option>
              </select>
            </div>

            <div className="col-lg-2 col-md-4 col-6">
              <label className="form-label small fw-semibold mb-1">Giá từ (₫)</label>
              <input
                type="number"
                min="0"
                step="10000"
                className="form-control"
                placeholder="VD: 50000"
                value={minPriceParam}
                onChange={(e) => updateParams({ minPrice: e.target.value })}
              />
            </div>

            <div className="col-lg-2 col-md-4 col-6">
              <label className="form-label small fw-semibold mb-1">Giá đến (₫)</label>
              <input
                type="number"
                min="0"
                step="10000"
                className="form-control"
                placeholder="VD: 300000"
                value={maxPriceParam}
                onChange={(e) => updateParams({ maxPrice: e.target.value })}
              />
            </div>

            <div className="col-12 d-flex flex-wrap justify-content-between align-items-center gap-3 pt-2 border-top" style={{ borderColor: "var(--xmas-border)" }}>
              <div className="d-flex flex-wrap align-items-center gap-3">
                <span className="small text-muted d-inline-flex align-items-center gap-1">
                  <Filter size={14} />
                  Tìm thấy <strong className="text-dark">{pagination.totalItems}</strong> quyển sách
                </span>
                <div className="form-check form-switch mb-0">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    id="inStockSwitch"
                    checked={inStockParam}
                    onChange={(e) => updateParams({ inStockOnly: e.target.checked })}
                  />
                  <label className="form-check-label small" htmlFor="inStockSwitch">
                    Chỉ hiện sách còn hàng
                  </label>
                </div>
              </div>

              <div className="d-flex align-items-center gap-2">
                <SlidersHorizontal size={15} className="text-muted" />
                <select
                  className="form-select form-select-sm"
                  style={{ width: 190 }}
                  value={sortParam}
                  onChange={(e) => updateParams({ sort: e.target.value })}
                  aria-label="Sắp xếp sách"
                >
                  <option value="newest">Mới nhất</option>
                  <option value="bestseller">Bán chạy nhất</option>
                  <option value="price_asc">Giá: Thấp đến cao</option>
                  <option value="price_desc">Giá: Cao đến thấp</option>
                  <option value="discount">Giảm giá nhiều nhất</option>
                  <option value="title_asc">Tên sách (A → Z)</option>
                </select>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1"
                  onClick={handleReset}
                  title="Xóa bộ lọc"
                >
                  <RotateCcw size={14} />
                  <span className="d-none d-sm-inline">Đặt lại</span>
                </button>
              </div>
            </div>
          </form>
        </div>

        {loading ? (
          <LoadingState message="Đang tìm kiếm sách phù hợp..." />
        ) : error ? (
          <ErrorState message={error} onRetry={fetchBooks} />
        ) : books.length === 0 ? (
          <EmptyState
            title="Không tìm thấy sách phù hợp"
            description="Hãy thử thay đổi từ khóa, mức giá hoặc xóa bộ lọc để xem thêm nhiều tựa sách khác."
            action={
              <button className="btn btn-xmas-primary rounded-pill px-4" onClick={handleReset}>
                Xem tất cả sách
              </button>
            }
          />
        ) : (
          <>
            <div className="row g-4">
              {books.map((book) => (
                <div className="col-6 col-md-4 col-lg-3" key={book.maSach}>
                  <BookCard book={book} />
                </div>
              ))}
            </div>
            <Pagination
              currentPage={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={(page) => updateParams({ page })}
            />
          </>
        )}
      </div>
    </div>
  );
}

export default Books;
