import React from "react";
import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";

function Cart() {
  const {
    cartItems, increaseQuantity, decreaseQuantity,
    removeFromCart, clearCart, totalPrice
  } = useCart();

  const formatPrice = (price) => Number(price).toLocaleString("vi-VN") + " đ";

  return (
    <div className="container my-5">
      <h2 className="mb-4">Giỏ hàng của bạn</h2>

      {cartItems.length === 0 ? (
        <div className="text-center p-5 border rounded bg-white">
          <h4>Giỏ hàng đang trống!</h4>
          <p>Hãy chọn những quyển sách bạn yêu thích.</p>
          <Link to="/books" className="btn btn-primary">Tiếp tục mua sách</Link>
        </div>
      ) : (
        <>
          <div className="table-responsive bg-white">
            <table className="table table-bordered align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Sách</th><th>Đơn giá</th><th>Số lượng</th>
                  <th>Thành tiền</th><th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {cartItems.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="d-flex align-items-center gap-3">
                        <img src={item.image} alt={item.title}
                          style={{ width: 58, height: 76, objectFit: "contain" }} />
                        <strong>{item.title}</strong>
                      </div>
                    </td>
                    <td>{formatPrice(item.price)}</td>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        <button className="btn btn-outline-secondary btn-sm"
                          onClick={() => decreaseQuantity(item.id)} aria-label="Giảm">−</button>
                        <span>{item.quantity}</span>
                        <button className="btn btn-outline-secondary btn-sm"
                          onClick={() => increaseQuantity(item.id)} aria-label="Tăng">+</button>
                      </div>
                    </td>
                    <td>{formatPrice(item.price * item.quantity)}</td>
                    <td>
                      <button className="btn btn-danger btn-sm"
                        onClick={() => removeFromCart(item.id)}>Xóa</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="d-flex flex-column align-items-end mt-4">
            <h4>Tổng tiền: <span className="text-danger">{formatPrice(totalPrice)}</span></h4>
            <div className="mt-3 d-flex flex-wrap gap-2">
              <button className="btn btn-outline-danger" onClick={clearCart}>
                Xóa toàn bộ
              </button>
              <Link to="/books" className="btn btn-outline-primary">Tiếp tục mua sách</Link>
              <button className="btn btn-success" disabled>
                Thanh toán (sẽ làm ở bước sau)
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default Cart;
