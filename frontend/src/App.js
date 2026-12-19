import React, { useState } from "react";
import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { ToastProvider } from "./context/ToastContext";
import Header from "./components/Header";
import Footer from "./components/Footer";
import SnowEffect from "./components/SnowEffect";
import { RequireAdmin, RequireCustomer } from "./components/ProtectedRoute";

import Home from "./pages/Home";
import Books from "./pages/Books";
import Categories from "./pages/Categories";
import BookDetail from "./pages/BookDetail";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Orders from "./pages/Orders";
import OrderDetail from "./pages/OrderDetail";
import Account from "./pages/Account";
import AdminLogin from "./pages/AdminLogin";
import Admin from "./pages/Admin";

function StoreLayout({ children, snowEnabled, onToggleSnow }) {
  return (
    <>
      <SnowEffect enabled={snowEnabled} />
      <Header snowEnabled={snowEnabled} onToggleSnow={onToggleSnow} />
      <main>{children}</main>
      <Footer />
    </>
  );
}

function App() {
  const [snowEnabled, setSnowEnabled] = useState(true);
  const toggleSnow = () => setSnowEnabled((prev) => !prev);

  return (
    <ToastProvider>
      <AuthProvider>
        <CartProvider>
          <BrowserRouter>
            <Routes>
              {/* Admin routes use separate dedicated layout */}
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route
                path="/admin"
                element={
                  <RequireAdmin>
                    <Admin />
                  </RequireAdmin>
                }
              />

              {/* Customer-facing Christmas BookStore 2026 routes */}
              <Route
                path="*"
                element={
                  <StoreLayout snowEnabled={snowEnabled} onToggleSnow={toggleSnow}>
                    <Routes>
                      <Route path="/" element={<Home />} />
                      <Route path="/books" element={<Books />} />
                      <Route path="/categories" element={<Categories />} />
                      <Route path="/books/:id" element={<BookDetail />} />
                      <Route path="/login" element={<Login />} />
                      <Route path="/register" element={<Register />} />
                      <Route path="/cart" element={<Cart />} />
                      <Route
                        path="/checkout"
                        element={
                          <RequireCustomer>
                            <Checkout />
                          </RequireCustomer>
                        }
                      />
                      <Route
                        path="/orders"
                        element={
                          <RequireCustomer>
                            <Orders />
                          </RequireCustomer>
                        }
                      />
                      <Route
                        path="/orders/:id"
                        element={
                          <RequireCustomer>
                            <OrderDetail />
                          </RequireCustomer>
                        }
                      />
                      <Route
                        path="/account"
                        element={
                          <RequireCustomer>
                            <Account />
                          </RequireCustomer>
                        }
                      />
                      <Route
                        path="*"
                        element={
                          <div className="container py-5 text-center">
                            <h1 className="font-display fw-bold mb-2" style={{ color: "var(--xmas-red)" }}>
                              404
                            </h1>
                            <h3 className="mb-3">Không tìm thấy trang bạn yêu cầu</h3>
                            <Link to="/" className="btn btn-xmas-primary rounded-pill px-4">
                              Về trang chủ
                            </Link>
                          </div>
                        }
                      />
                    </Routes>
                  </StoreLayout>
                }
              />
            </Routes>
          </BrowserRouter>
        </CartProvider>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
