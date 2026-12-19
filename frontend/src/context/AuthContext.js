import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  authApi,
  clearGuestSessionId,
  getOrCreateGuestSessionId,
  getStoredToken,
  setStoredToken,
} from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadCurrentUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const data = await authApi.getMe();
      setUser(data.user || null);
    } catch {
      // Token het han hoac khong hop le -> xoa token
      setStoredToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCurrentUser();
  }, [loadCurrentUser]);

  const login = useCallback(async (identifier, matKhau) => {
    const maPhien = getOrCreateGuestSessionId();
    const data = await authApi.login({ identifier, matKhau, maPhien });
    setStoredToken(data.token);
    setUser(data.user);
    if (data.cartMerge?.merged) {
      clearGuestSessionId();
    }
    return data;
  }, []);

  const register = useCallback(async (payload) => {
    const maPhien = getOrCreateGuestSessionId();
    const data = await authApi.register({ ...payload, maPhien });
    setStoredToken(data.token);
    setUser(data.user);
    if (data.cartMerge?.merged) {
      clearGuestSessionId();
    }
    return data;
  }, []);

  const logout = useCallback(() => {
    setStoredToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!getStoredToken()) return null;
    const data = await authApi.getMe();
    setUser(data.user || null);
    return data.user;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.vaiTro === "ADMIN",
        isCustomer: user?.vaiTro === "KHACHHANG",
        login,
        register,
        logout,
        setUser,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth phải được dùng bên trong AuthProvider");
  }
  return context;
}
