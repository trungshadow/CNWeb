import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { cartApi } from "../services/api";
import { useAuth } from "./AuthContext";

const CartContext = createContext(null);

const EMPTY_CART = {
  items: [],
  totalQuantity: 0,
  subtotal: 0,
  total: 0,
  hasStockIssue: false,
};

export function CartProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [loading, setLoading] = useState(false);

  const applyCartResponse = (data) => {
    setCart({
      items: data.items || [],
      totalQuantity: Number(data.totalQuantity || 0),
      subtotal: Number(data.subtotal || 0),
      total: Number(data.total || 0),
      hasStockIssue: Boolean(data.hasStockIssue),
    });
  };

  const fetchCart = useCallback(async () => {
    if (user?.vaiTro === "ADMIN") {
      setCart(EMPTY_CART);
      return;
    }
    setLoading(true);
    try {
      const data = await cartApi.getCart();
      applyCartResponse(data);
    } catch {
      setCart(EMPTY_CART);
    } finally {
      setLoading(false);
    }
  }, [user?.vaiTro]);

  useEffect(() => {
    if (!authLoading) {
      fetchCart();
    }
  }, [authLoading, user?.maKhachHang, fetchCart]);

  const addToCart = useCallback(async (maSach, soLuong = 1) => {
    const data = await cartApi.addItem(maSach, soLuong);
    applyCartResponse(data);
    return data;
  }, []);

  const updateQuantity = useCallback(async (cartItemId, soLuong) => {
    const data = await cartApi.updateItem(cartItemId, soLuong);
    applyCartResponse(data);
    return data;
  }, []);

  const removeFromCart = useCallback(async (cartItemId) => {
    const data = await cartApi.removeItem(cartItemId);
    applyCartResponse(data);
    return data;
  }, []);

  const clearCart = useCallback(async () => {
    const data = await cartApi.clearCart();
    applyCartResponse(data);
    return data;
  }, []);

  return (
    <CartContext.Provider
      value={{
        cartItems: cart.items,
        totalQuantity: cart.totalQuantity,
        subtotal: cart.subtotal,
        totalPrice: cart.total,
        hasStockIssue: cart.hasStockIssue,
        loading,
        fetchCart,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart phải được dùng bên trong CartProvider");
  }
  return context;
}
