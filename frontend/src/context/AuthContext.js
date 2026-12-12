import React, { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("currentUser");
      return saved ? JSON.parse(saved) : null;
    } catch {
      localStorage.removeItem("currentUser");
      return null;
    }
  });

  const login = (email, password) => {
    let users = [];
    try {
      users = JSON.parse(localStorage.getItem("registeredUsers") || "[]");
    } catch {
      users = [];
    }

    const normalizedEmail = email.trim().toLowerCase();
    const found = users.find(
      (item) =>
        item.email.trim().toLowerCase() === normalizedEmail &&
        item.password === password
    );

    if (!found) return false;

    const loggedInUser = {
      fullName: found.fullName,
      email: found.email
    };
    localStorage.setItem("currentUser", JSON.stringify(loggedInUser));
    setUser(loggedInUser);
    return true;
  };

  const logout = () => {
    localStorage.removeItem("currentUser");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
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
