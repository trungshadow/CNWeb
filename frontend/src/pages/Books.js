import React, { useMemo, useState } from "react";
import books from "../data/books";
import BookCard from "../components/BookCard";
import Pagination from "../components/Pagination";

function Books() {
  const [keyword, setKeyword] = useState("");
  const [category, setCategory] = useState("Tất cả");
  const [currentPage, setCurrentPage] = useState(1);
  const booksPerPage = 4;

  const categories = ["Tất cả", ...new Set(books.map((book) => book.category))];

  const filteredBooks = useMemo(() => {
    const normalized = keyword.trim().toLowerCase();
    return books.filter((book) => {
      const matchesKeyword =
        book.title.toLowerCase().includes(normalized) ||
        book.author.toLowerCase().includes(normalized);
      const matchesCategory = category === "Tất cả" || book.category === category;
      return matchesKeyword && matchesCategory;
    });
  }, [keyword, category]);

  const totalPages = Math.max(1, Math.ceil(filteredBooks.length / booksPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * booksPerPage;
  const visibleBooks = filteredBooks.slice(startIndex, startIndex + booksPerPage);

  const handleKeyword = (value) => {
    setKeyword(value);
    setCurrentPage(1);
  };

  const handleCategory = (value) => {
    setCategory(value);
    setCurrentPage(1);
  };

  return (
    <div className="container my-5">
      <h2 className="mb-4">Danh sách sách</h2>

      <div className="row g-2 mb-4">
        <div className="col-md-8">
          <input
            className="form-control"
            type="search"
            placeholder="Tìm theo tên sách hoặc tác giả..."
            value={keyword}
            onChange={(e) => handleKeyword(e.target.value)}
          />
        </div>
        <div className="col-md-4">
          <select className="form-select" value={category}
            onChange={(e) => handleCategory(e.target.value)}>
            {categories.map((item) => <option key={item}>{item}</option>)}
          </select>
        </div>
      </div>

      <p className="text-muted">Tìm thấy {filteredBooks.length} quyển sách</p>

      {visibleBooks.length > 0 ? (
        <>
          <div className="row g-4">
            {visibleBooks.map((book) => (
              <div className="col-6 col-md-4 col-lg-3" key={book.id}>
                <BookCard book={book} />
              </div>
            ))}
          </div>
          <Pagination currentPage={safePage} totalPages={totalPages}
            onPageChange={setCurrentPage} />
        </>
      ) : (
        <div className="alert alert-warning">Không tìm thấy sách phù hợp.</div>
      )}
    </div>
  );
}

export default Books;
