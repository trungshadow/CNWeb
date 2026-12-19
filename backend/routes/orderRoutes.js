const express = require("express");
const orderController = require("../controllers/orderController");
const { verifyToken, requireCustomer } = require("../middleware/authMiddleware");

const router = express.Router();

// Chi khach hang da dang nhap moi duoc tao/xem/huy don cua chinh minh
router.use(verifyToken, requireCustomer);

router.post("/", orderController.createOrder);
router.get("/my", orderController.getMyOrders);
router.get("/:id", orderController.getOrderDetail);
router.post("/:id/cancel", orderController.cancelOrder);

module.exports = router;
