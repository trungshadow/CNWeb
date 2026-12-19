import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Flame,
  Gift,
  Percent,
  Snowflake,
  Sparkles,
  Star,
  Tag,
} from "lucide-react";
import { catalogApi } from "../services/api";
import { getErrorMessage } from "../utils/formatters";
import BookCard from "../components/BookCard";
import { ChristmasTreeIcon, OrnamentDivider } from "../components/ChristmasDecor";
import { ErrorState, LoadingState } from "../components/LoadingState";

function SectionHeader({ eyebrow, icon, title, linkTo, linkLabel = "Xem tất cả" }) {
  return (
    <div className="xmas-section-header">
      <div>
        <div className="xmas-section-eyebrow">
          {icon}
          <span>{eyebrow}</span>
        </div>
        <h2 className="xmas-section-title">{title}</h2>
      </div>
      {linkTo && (
        <Link
          to={linkTo}
          className="btn btn-sm btn-xmas-outline rounded-pill px-3 d-inline-flex align-items-center gap-1"
        >
          <span>{linkLabel}</span>
          <ArrowRight size={15} />
        </Link>
      )}
    </div>
  );
}

function Home() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadHome = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await catalogApi.getHomeSections();
      setData(res);
    } catch (err) {
      setError(getErrorMessage(err, "Chưa thể kết nối tới cơ sở dữ liệu cửa hàng."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHome();
  }, [loadHome]);

  const sections = data?.sections || {};
  const categories = data?.categories || [];

  return (
    <div className="container py-4">
      {/* HERO BANNER */}
      <section className="xmas-hero p-4 p-md-5 mb-5">
        <div
          className="xmas-hero-bg"
          style={{ backgroundImage: "url('/images/christmas-hero.jpg')" }}
          aria-hidden="true"
        />
        <div className="xmas-hero-overlay" aria-hidden="true" />
        <div className="row align-items-center g-4 xmas-hero-content py-md-3">
          <div className="col-lg-8">
            <span className="xmas-pill mb-3">
              <Snowflake size={14} />
              Mùa Lễ Hội Đặc Biệt • 2026
            </span>
            <h1 className="xmas-hero-title mb-3">
              CHRISTMAS BOOKSTORE{" "}
              <span className="xmas-gold-accent">2026</span>
            </h1>
            <p className="lead mb-4 opacity-90" style={{ maxWidth: 620 }}>
              Trao tặng tri thức, sưởi ấm mùa đông. Khám phá những tựa sách tuyển
              chọn, hộp quà Giáng sinh tinh tế và ưu đãi đặc biệt lên đến{" "}
              <strong className="xmas-gold-accent">25%</strong> dành riêng cho mùa Noel 2026.
            </p>
            <div className="d-flex flex-wrap gap-3 mb-4">
              <Link
                to="/books?collection=christmas"
                className="btn btn-xmas-gold btn-lg rounded-pill px-4 d-inline-flex align-items-center gap-2"
              >
                <Gift size={19} />
                <span>Khám phá quà Noel</span>
              </Link>
              <Link
                to="/books"
                className="btn btn-outline-light btn-lg rounded-pill px-4 d-inline-flex align-items-center gap-2"
              >
                <BookOpen size={18} />
                <span>Xem tất cả sách</span>
              </Link>
            </div>
            <div className="xmas-hero-stats">
              <div className="xmas-hero-stat">
                <div className="fw-bold fs-5 xmas-gold-accent">
                  {data ? `${categories.length}+` : "5+"}
                </div>
                <div className="small opacity-75">Danh mục chọn lọc</div>
              </div>
              <div className="xmas-hero-stat">
                <div className="fw-bold fs-5 xmas-gold-accent">100%</div>
                <div className="small opacity-75">Sách chính hãng</div>
              </div>
              <div className="xmas-hero-stat">
                <div className="fw-bold fs-5 xmas-gold-accent">Noel 2026</div>
                <div className="small opacity-75">Gói quà miễn phí</div>
              </div>
            </div>
          </div>

          <div className="col-lg-4 d-none d-lg-flex flex-column align-items-center text-center">
            <div
              className="p-4 rounded-4"
              style={{
                background: "rgba(255,255,255,0.08)",
                border: "1px solid rgba(231, 203, 131, 0.4)",
                backdropFilter: "blur(6px)",
              }}
            >
              <ChristmasTreeIcon size={92} className="mb-2" />
              <h5 className="font-display fw-bold xmas-gold-accent mb-1">
                Ưu Đãi Giáng Sinh
              </h5>
              <p className="small opacity-90 mb-3">
                Tặng kèm thiệp chúc Giáng sinh & ruy băng vàng sang trọng cho mọi đơn hàng.
              </p>
              <Link
                to="/books?collection=discount"
                className="btn btn-xmas-primary btn-sm rounded-pill px-3"
              >
                Săn sách giảm giá
              </Link>
            </div>
          </div>
        </div>
      </section>

      {loading ? (
        <LoadingState message="Đang tải kệ sách mùa Giáng sinh 2026..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadHome} />
      ) : (
        <>
          {/* FEATURED BOOKS */}
          <section className="mb-5">
            <SectionHeader
              eyebrow="Tuyển chọn biên tập viên"
              icon={<Star size={14} />}
              title="Sách Nổi Bật"
              linkTo="/books?collection=featured"
            />
            <div className="row g-4">
              {(sections.featured || []).map((book) => (
                <div className="col-6 col-md-4 col-lg-3" key={book.maSach}>
                  <BookCard book={book} />
                </div>
              ))}
            </div>
          </section>

          {/* SPECIAL CHRISTMAS GIFT SECTION */}
          <section className="xmas-gift-section mb-5">
            <div className="xmas-section-header">
              <div>
                <div className="xmas-section-eyebrow">
                  <Gift size={15} />
                  <span>Gợi ý quà tặng độc quyền</span>
                </div>
                <h2 className="xmas-section-title">
                  Bộ Sưu Tập Giáng Sinh 2026
                </h2>
                <p className="small opacity-75 mb-0 mt-1">
                  Những cuốn sách ấm áp, giàu cảm hứng để dành tặng người thân yêu trong đêm Noel.
                </p>
              </div>
              <Link
                to="/books?collection=christmas"
                className="btn btn-xmas-gold btn-sm rounded-pill px-3 d-inline-flex align-items-center gap-1"
              >
                <span>Xem bộ sưu tập</span>
                <ArrowRight size={15} />
              </Link>
            </div>
            <div className="row g-4">
              {(sections.christmasGifts || []).map((book) => (
                <div className="col-6 col-md-4 col-lg-3" key={`xmas-${book.maSach}`}>
                  <BookCard book={book} />
                </div>
              ))}
            </div>
          </section>

          {/* BROWSE BY CATEGORY */}
          <section className="mb-5">
            <SectionHeader
              eyebrow="Thư viện đa dạng"
              icon={<Tag size={14} />}
              title="Khám Phá Theo Danh Mục"
              linkTo="/categories"
              linkLabel="Tất cả danh mục"
            />
            <div className="row g-3">
              {categories.map((cat) => (
                <div className="col-6 col-md-4 col-lg" key={cat.maDanhMuc}>
                  <Link
                    to={`/books?categoryId=${cat.maDanhMuc}`}
                    className="xmas-cat-card"
                  >
                    <div>
                      <div className="xmas-cat-icon">
                        <BookOpen size={22} />
                      </div>
                      <h6 className="fw-bold mb-1">{cat.tenDanhMuc}</h6>
                      <p className="small text-muted mb-2" style={{ minHeight: "2.4em" }}>
                        {cat.moTa || "Tuyển tập những đầu sách giá trị"}
                      </p>
                    </div>
                    <span className="small fw-semibold" style={{ color: "var(--xmas-red)" }}>
                      {cat.soLuongSach} đầu sách →
                    </span>
                  </Link>
                </div>
              ))}
            </div>
          </section>

          <OrnamentDivider label="Ưa chuộng & Mới phát hành" />

          {/* BEST SELLERS */}
          <section className="mb-5">
            <SectionHeader
              eyebrow="Được độc giả yêu thích"
              icon={<Flame size={14} />}
              title="Sách Bán Chạy"
              linkTo="/books?collection=bestseller"
            />
            <div className="row g-4">
              {(sections.bestSellers || []).map((book) => (
                <div className="col-6 col-md-4 col-lg-3" key={`best-${book.maSach}`}>
                  <BookCard book={book} />
                </div>
              ))}
            </div>
          </section>

          {/* DISCOUNTED BOOKS (only show if migration discount records exist) */}
          {sections.discounted && sections.discounted.length > 0 && (
            <section className="mb-5">
              <SectionHeader
                eyebrow="Siêu ưu đãi Noel 2026"
                icon={<Percent size={14} />}
                title="Sách Đang Giảm Giá"
                linkTo="/books?collection=discount"
              />
              <div className="row g-4">
                {sections.discounted.map((book) => (
                  <div className="col-6 col-md-4 col-lg-3" key={`sale-${book.maSach}`}>
                    <BookCard book={book} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* NEW ARRIVALS */}
          <section className="mb-5">
            <SectionHeader
              eyebrow="Vừa lên kệ"
              icon={<Sparkles size={14} />}
              title="Sách Mới Về"
              linkTo="/books?sort=newest"
            />
            <div className="row g-4">
              {(sections.newArrivals || []).map((book) => (
                <div className="col-6 col-md-4 col-lg-3" key={`new-${book.maSach}`}>
                  <BookCard book={book} />
                </div>
              ))}
            </div>
          </section>

          {/* PROMO CTA BANNER */}
          <section className="xmas-promo-banner p-4 p-md-5 mt-4">
            <div className="row align-items-center g-4">
              <div className="col-lg-8">
                <span className="xmas-pill mb-2">
                  <Sparkles size={13} />
                  Mùa Đọc Sách An Lành
                </span>
                <h2 className="font-display fw-bold mb-2">
                  Tìm món quà Giáng sinh trọn vẹn chỉ trong vài phút
                </h2>
                <p className="mb-0 opacity-90">
                  Mỗi đơn hàng tại <strong>Christmas BookStore 2026</strong> đều được
                  kiểm tra tồn kho theo thời gian thực và giao tận tay người nhận.
                </p>
              </div>
              <div className="col-lg-4 text-lg-end">
                <Link
                  to="/books"
                  className="btn btn-xmas-gold btn-lg rounded-pill px-4 d-inline-flex align-items-center gap-2"
                >
                  <span>Mua sắm ngay</span>
                  <ArrowRight size={18} />
                </Link>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default Home;
