import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Gift, Tag } from "lucide-react";
import { catalogApi } from "../services/api";
import { getErrorMessage } from "../utils/formatters";
import { ErrorState, LoadingState } from "../components/LoadingState";

function Categories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await catalogApi.getCategories();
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

  return (
    <div>
      <section className="xmas-page-banner">
        <div className="container">
          <div className="d-flex align-items-center gap-2 small text-uppercase fw-bold mb-1" style={{ color: "var(--xmas-gold-light)", letterSpacing: "0.1em" }}>
            <Tag size={14} />
            Thư viện Christmas BookStore 2026
          </div>
          <h1 className="font-display fw-bold mb-1">Danh Mục Sách</h1>
          <p className="mb-0 opacity-85">
            Chọn thể loại yêu thích để tìm cuốn sách hoàn hảo cho bạn và người thân.
          </p>
        </div>
      </section>

      <div className="container pb-5">
        {loading ? (
          <LoadingState message="Đang tải danh mục..." />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : (
          <div className="row g-4">
            {categories.map((cat) => (
              <div className="col-12 col-sm-6 col-lg-4" key={cat.maDanhMuc}>
                <Link
                  to={`/books?categoryId=${cat.maDanhMuc}`}
                  className="xmas-cat-card p-4"
                >
                  <div>
                    <div className="d-flex justify-content-between align-items-start mb-3">
                      <div className="xmas-cat-icon mb-0">
                        <BookOpen size={24} />
                      </div>
                      <span
                        className="badge rounded-pill px-3 py-2"
                        style={{
                          background: "var(--xmas-gold-soft)",
                          color: "var(--xmas-green-dark)",
                          border: "1px solid var(--xmas-gold)",
                        }}
                      >
                        {cat.soLuongSach} cuốn sách
                      </span>
                    </div>
                    <h4 className="font-display fw-bold mb-2">{cat.tenDanhMuc}</h4>
                    <p className="text-muted small mb-4">
                      {cat.moTa || "Khám phá các đầu sách tuyển chọn thuộc thể loại này."}
                    </p>
                  </div>
                  <div
                    className="fw-bold small d-inline-flex align-items-center gap-1"
                    style={{ color: "var(--xmas-red)" }}
                  >
                    <span>Xem sách trong danh mục</span>
                    <ArrowRight size={15} />
                  </div>
                </Link>
              </div>
            ))}

            <div className="col-12 col-sm-6 col-lg-4">
              <Link
                to="/books?collection=christmas"
                className="xmas-cat-card p-4 text-white"
                style={{
                  background: "linear-gradient(135deg, var(--xmas-red-dark) 0%, var(--xmas-red) 55%, var(--xmas-green) 100%)",
                  borderColor: "var(--xmas-gold)",
                }}
              >
                <div>
                  <div className="mb-3">
                    <div
                      className="d-inline-flex align-items-center justify-content-center rounded-3"
                      style={{
                        width: 48,
                        height: 48,
                        background: "rgba(231, 203, 131, 0.2)",
                        color: "var(--xmas-gold-light)",
                      }}
                    >
                      <Gift size={24} />
                    </div>
                  </div>
                  <h4 className="font-display fw-bold mb-2 text-white">
                    Bộ Sưu Tập Giáng Sinh 2026
                  </h4>
                  <p className="small opacity-85 mb-4">
                    Gợi ý những món quà sách ý nghĩa được đóng gói tinh tế cho mùa lễ hội Noel.
                  </p>
                </div>
                <div
                  className="fw-bold small d-inline-flex align-items-center gap-1"
                  style={{ color: "var(--xmas-gold-light)" }}
                >
                  <span>Khám phá ngay</span>
                  <ArrowRight size={15} />
                </div>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Categories;
