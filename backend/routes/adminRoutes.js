const express = require("express");
const adminController = require("../controllers/adminController");
const { verifyToken, requireAdmin } = require("../middleware/authMiddleware");

const router = express.Router();

// Bao ve tuyet doi moi API quan tri
router.use(verifyToken, requireAdmin);

router.get("/stats", adminController.getDashboardStats);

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
