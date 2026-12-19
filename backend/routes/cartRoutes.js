const express = require("express");
const cartController = require("../controllers/cartController");
const { optionalAuth } = require("../middleware/authMiddleware");

const router = express.Router();

// Tat ca thao tac gio hang ho tro ca khach da dang nhap (Bearer JWT) lan khach vang lai (X-Session-Id)
router.use(optionalAuth);

router.get("/", cartController.getCart);
router.post("/items", cartController.addCartItem);
router.put("/items/:cartItemId", cartController.updateCartItem);
router.delete("/items/:cartItemId", cartController.removeCartItem);
router.delete("/clear", cartController.clearCart);

module.exports = router;
