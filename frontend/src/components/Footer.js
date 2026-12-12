import React from "react";

function Footer() {
  return (
    <footer className="footer mt-5 py-4">
      <div className="container text-center">
        <h5>BookStore</h5>
        <p className="mb-1">Không gian dành cho người yêu sách.</p>
        <small>© {new Date().getFullYear()} BookStore. Bài tập lớn Công nghệ Web.</small>
      </div>
    </footer>
  );
}

export default Footer;
