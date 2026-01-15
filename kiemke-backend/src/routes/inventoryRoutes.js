const express = require("express");
const router = express.Router();
const inventoryController = require("../controllers/inventoryController");
const { protect } = require("../middleware/authMiddleware");
const inventoryValidation =
  require("../middleware/validator").inventoryValidation;

router.use(protect);

router.get(
  "/cards",
  inventoryValidation.getCards,
  inventoryController.getCards
);
router.get("/cards/summary", inventoryController.getCardSummary);
router.get(
  "/cards/:id",
  inventoryValidation.getCardById,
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
