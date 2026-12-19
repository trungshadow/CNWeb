const express = require("express");
const multer = require("multer");
const path = require("path");
const adminController = require("../controllers/adminController");
const importController = require("../controllers/importController");
const { verifyToken, requireAdmin } = require("../middleware/authMiddleware");

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(String(file.originalname || "")).toLowerCase();
    if (![".xlsx", ".xls", ".csv"].includes(ext)) {
      const err = new Error(
        "Định dạng file không hợp lệ. Chỉ chấp nhận file Excel (.xlsx, .xls) hoặc CSV (.csv)."
      );
      err.statusCode = 400;
      return cb(err);
    }
    return cb(null, true);
  },
});

function handleSingleFileUpload(req, res, next) {
  upload.single("file")(req, res, (err) => {
    if (!err) return next();
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        success: false,
        message: "Dung lượng file vượt quá giới hạn 5MB.",
      });
    }
    return res.status(err.statusCode || 400).json({
      success: false,
      message: err.message || "Không thể đọc file tải lên.",
    });
  });
}

// Bao ve tuyet doi moi API quan tri
router.use(verifyToken, requireAdmin);

router.get("/stats", adminController.getDashboardStats);

router.get("/books/import-template", importController.downloadBooksTemplate);
router.post("/books/import", handleSingleFileUpload, importController.importBooksFromFile);

router.get("/books", adminController.listBooks);
router.post("/books", adminController.createBook);
router.put("/books/:id", adminController.updateBook);
router.delete("/books/:id", adminController.softDeleteBook);
router.patch("/books/:id/stock", adminController.updateInventoryStock);

router.get("/categories", adminController.listCategories);
router.post("/categories", adminController.createCategory);
router.put("/categories/:id", adminController.updateCategory);
router.delete("/categories/:id", adminController.softDeleteCategory);

router.get("/orders", adminController.listOrders);
router.get("/orders/:id", adminController.getOrderDetailAdmin);
router.patch("/orders/:id/status", adminController.updateOrderStatus);

router.get("/customers", adminController.listCustomers);
router.patch("/customers/:id/status", adminController.toggleCustomerStatus);

module.exports = router;
