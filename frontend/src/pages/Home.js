import React from "react";
import { Link } from "react-router-dom";
import books from "../data/books";
import BookCard from "../components/BookCard";

function Home() {
  const featuredBooks = books.slice(0, 4);

  return (
    <div className="container my-4">
      <section className="hero p-4 p-md-5 mb-5">
        <div className="row align-items-center">
          <div className="col-md-8">
            <h1 className="display-5 fw-bold">Chào mừng đến với BookStore</h1>
            <p className="lead">Khám phá những cuốn sách phù hợp với bạn.</p>
            <Link to="/books" className="btn btn-primary btn-lg">Khám phá sách</Link>
          </div>
          <div className="col-md-4 text-center mt-4 mt-md-0">
            <span style={{ fontSize: "6rem" }} role="img" aria-label="Sách">📚</span>
          </div>
        </div>
      </section>

      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2>Sách nổi bật</h2>
        <Link to="/books">Xem tất cả</Link>
      </div>
      <div className="row g-4">
        {featuredBooks.map((book) => (
          <div className="col-6 col-md-4 col-lg-3" key={book.id}>
            <BookCard book={book} />
          </div>
        ))}
      </div>
    </div>
  );
}

export default Home;
