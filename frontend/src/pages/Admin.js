import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BookOpen,
  Boxes,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Package,
  Tags,
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { ChristmasTreeIcon } from "../components/ChristmasDecor";
import AdminOverview from "./admin/AdminOverview";
import AdminBooks from "./admin/AdminBooks";
import AdminCategories from "./admin/AdminCategories";
import AdminOrders from "./admin/AdminOrders";
import AdminCustomers from "./admin/AdminCustomers";
import AdminInventory from "./admin/AdminInventory";

const NAV_ITEMS = [
  { key: "overview", label: "Tổng quan", icon: LayoutDashboard },
  { key: "orders", label: "Đơn hàng", icon: Package },
  { key: "books", label: "Quản lý sách", icon: BookOpen },
  { key: "categories", label: "Danh mục", icon: Tags },
  { key: "inventory", label: "Tồn kho", icon: Boxes },
  { key: "customers", label: "Khách hàng", icon: Users },
];

function Admin() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");

  const activeMeta = NAV_ITEMS.find((i) => i.key === activeTab) || NAV_ITEMS[0];

  const handleLogout = () => {
    logout();
    showToast("Đã đăng xuất khỏi trang quản trị.");
    navigate("/admin/login");
  };

  const renderContent = () => {
    switch (activeTab) {
      case "books":
        return <AdminBooks />;
      case "categories":
        return <AdminCategories />;
      case "orders":
        return <AdminOrders />;
      case "customers":
        return <AdminCustomers />;
      case "inventory":
        return <AdminInventory />;
      default:
        return <AdminOverview onNavigate={setActiveTab} />;
    }
  };

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar p-3">
        <div className="d-flex align-items-center gap-2 px-2 pb-3 mb-3 border-bottom" style={{ borderColor: "rgba(231, 203, 131, 0.25)" }}>
          <ChristmasTreeIcon size={34} />
          <div>
            <div className="font-display fw-bold text-white" style={{ fontSize: "0.95rem" }}>
              BOOKSTORE 2026
            </div>
            <div style={{ fontSize: "0.68rem", color: "var(--xmas-gold-light)", letterSpacing: "0.14em" }}>
              ADMIN DASHBOARD
            </div>
          </div>
        </div>

        <nav className="flex-grow-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                className={`admin-nav-item ${activeTab === item.key ? "active" : ""}`}
                onClick={() => setActiveTab(item.key)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="pt-3 mt-3 border-top" style={{ borderColor: "rgba(231, 203, 131, 0.25)" }}>
          <Link to="/" className="admin-nav-item">
            <ExternalLink size={17} />
            <span>Về cửa hàng</span>
          </Link>
          <button
            type="button"
            className="admin-nav-item text-warning"
            onClick={handleLogout}
          >
            <LogOut size={17} />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div>
            <h4 className="font-display fw-bold mb-0" style={{ color: "var(--xmas-green-dark)" }}>
              {activeMeta.label}
            </h4>
            <div className="small text-muted">
              Bảng điều khiển Christmas BookStore 2026
            </div>
          </div>
          <div className="text-end">
            <div className="fw-bold small">{user?.hoTen}</div>
            <div className="text-muted" style={{ fontSize: "0.75rem" }}>
              {user?.email}
            </div>
          </div>
        </header>

        <div className="p-3 p-md-4 flex-grow-1">{renderContent()}</div>
      </div>
    </div>
  );
}

export default Admin;
