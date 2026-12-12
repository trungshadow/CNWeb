import React from "react";
import { Link, useParams } from "react-router-dom";
import books from "../data/books";
import { useCart } from "../context/CartContext";

function BookDetail() {
  const { id } = useParams();
  const book = books.find((item) => item.id === Number(id));
  const { addToCart } = useCart();

  if (!book) {
    return (
      <div className="container py-5">
        <h3>Không tìm thấy sách.</h3>
        <Link to="/books" className="btn btn-primary">Quay lại danh sách</Link>
      </div>
    );
  }

  const handleAddToCart = () => {
    addToCart(book);
    window.alert("Đã thêm sách vào giỏ hàng!");
  };

  return (
    <div className="container my-5">
      <div className="row g-5">
        <div className="col-md-5">
          <img className="detail-cover" src={book.image} alt={book.title}
            onError={(e) => { e.currentTarget.src = "https://placehold.co/400x550?text=Book"; }} />
        </div>
        <div className="col-md-7">
          <span className="badge text-bg-secondary mb-2">{book.category}</span>
          <h1>{book.title}</h1>
          <p className="text-muted">Tác giả: {book.author}</p>
          <h3 className="text-danger my-4">
            {Number(book.price).toLocaleString("vi-VN")} đ
          </h3>
          <p>{book.description}</p>
          <div className="d-flex gap-2 mt-4">
            <button className="btn btn-primary btn-lg" onClick={handleAddToCart}>
              Thêm vào giỏ hàng
            </button>
            <Link to="/cart" className="btn btn-outline-secondary btn-lg">
              Xem giỏ hàng
            </Link>
          </div>
          <div className="mt-4"><Link to="/books">← Quay lại danh sách sách</Link></div>
        </div>
      </div>
    </div>
  );
}

export default BookDetail;
