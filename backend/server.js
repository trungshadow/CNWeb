require("dotenv").config();
const express = require("express");
const cors = require("cors");

const { getPool, hasDbCredentials } = require("./config/database");
const { notFoundHandler, errorHandler } = require("./middleware/authMiddleware");

const authRoutes = require("./routes/authRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const bookRoutes = require("./routes/bookRoutes");
const cartRoutes = require("./routes/cartRoutes");
const orderRoutes = require("./routes/orderRoutes");
const adminRoutes = require("./routes/adminRoutes");

const app = express();
const PORT = Number(process.env.PORT || 5001);

const envOrigins = (process.env.FRONTEND_URL || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const allowedOrigins = Array.from(
  new Set([
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    ...envOrigins,
  ])
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      const corsErr = new Error(
        `Nguồn truy cập (CORS) không được phép: ${origin}`
      );
      corsErr.statusCode = 403;
      return callback(corsErr);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Session-Id"],
    exposedHeaders: ["Content-Disposition"],
  })
);

app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/api/health", async (_req, res) => {
  if (!hasDbCredentials) {
    return res.status(503).json({
      success: false,
      status: "needs_config",
      database: "not_configured",
      message:
        "Chưa cấu hình DB_USER / DB_PASSWORD trong backend/.env. Vui lòng xem backend/.env.example.",
    });
  }

  try {
    const pool = await getPool();
    await pool.request().query("SELECT 1 AS ok");
    return res.json({
      success: true,
      status: "ok",
      service: "Christmas BookStore 2026 API",
      database: "connected",
    });
  } catch (err) {
    return res.status(503).json({
      success: false,
      status: "error",
      database: "disconnected",
      message: err.message,
    });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/books", bookRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin", adminRoutes);

// Express 5 compatible catch-all 404 & error handlers
app.use(notFoundHandler);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(
    `[SERVER] Christmas BookStore 2026 API đang chạy tại http://localhost:${PORT}`
  );
  if (!hasDbCredentials) {
    console.warn(
      "[WARN] backend/.env chưa có DB_USER/DB_PASSWORD hợp lệ. API sẽ trả HTTP 503 cho tới khi cấu hình SQL Server."
    );
  }
});
