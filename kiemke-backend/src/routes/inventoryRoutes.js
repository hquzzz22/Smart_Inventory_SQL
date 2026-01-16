const express = require("express");
const router = express.Router();
const inventoryController = require("../controllers/inventoryController");
const { protect } = require("../middleware/authMiddleware");
const { inventoryValidation, validate } = require("../middleware/validator");

router.use(protect);

router.get(
  "/cards",
  ...inventoryValidation.getCards,
  validate,
  inventoryController.getCards
);
router.get("/cards/summary", inventoryController.getCardSummary);
router.get(
  "/cards/:id",
  ...inventoryValidation.getCardById,
  validate,
  inventoryController.getCardById
);
router.get(
  "/cards/product/:productId/warehouse/:warehouseId",
  inventoryController.getCardByProduct
);
router.get(
  "/cards/product/:productId/warehouse/:warehouseId/history",
  inventoryController.getTransactionHistory
);

module.exports = router;
