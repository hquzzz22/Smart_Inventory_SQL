const express = require("express");
const router = express.Router();
const goodsReceiptController = require("../controllers/goodsReceiptController");
const { protect } = require("../middleware/authMiddleware");
const goodsReceiptValidation =
  require("../middleware/validator").goodsReceiptValidation;

router.use(protect);

router
  .route("/")
  .get(goodsReceiptValidation.getAll, goodsReceiptController.getAll)
  .post(goodsReceiptValidation.create, goodsReceiptController.create);

router
  .route("/:id")
  .get(goodsReceiptValidation.getById, goodsReceiptController.getById)
  .put(goodsReceiptValidation.update, goodsReceiptController.update)
  .delete(goodsReceiptValidation.delete, goodsReceiptController.delete);

router.post("/:id/confirm", goodsReceiptController.confirm);
router.post("/:id/complete", goodsReceiptController.complete);

module.exports = router;
