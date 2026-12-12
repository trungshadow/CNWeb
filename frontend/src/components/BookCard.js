import React from "react";
import { Link } from "react-router-dom";

function BookCard({ book }) {
  const price = Number(book.price).toLocaleString("vi-VN") + " đ";

  return (
    <div className="card book-card">
      <img className="card-img-top book-cover" src={book.image} alt={book.title}
        onError={(e) => { e.currentTarget.src = "https://placehold.co/400x550?text=Book"; }} />
      <div className="card-body d-flex flex-column">
        <span className="badge text-bg-secondary align-self-start mb-2">{book.category}</span>
        <h5 className="card-title">{book.title}</h5>
        <p className="text-muted small mb-2">Tác giả: {book.author}</p>
        <p className="text-danger fw-bold mt-auto">{price}</p>
        <Link to={`/books/${book.id}`} className="btn btn-primary w-100">
          Xem chi tiết
        </Link>
      </div>
    </div>
  );
}

export default BookCard;
