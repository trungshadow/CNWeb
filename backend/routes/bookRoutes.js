const express = require("express");
const bookController = require("../controllers/bookController");

const router = express.Router();

router.get("/", bookController.getBooks);
router.get("/home-sections", bookController.getHomeSections);
router.get("/:id", bookController.getBookById);

module.exports = router;
