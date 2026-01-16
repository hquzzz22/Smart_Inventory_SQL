const express = require("express");
const router = express.Router();
const goodsReceiptController = require("../controllers/goodsReceiptController");
const { protect } = require("../middleware/authMiddleware");
const { goodsReceiptValidation, validate } = require("../middleware/validator");

router.use(protect);

router
  .route("/")
  .get(...goodsReceiptValidation.getAll, validate, goodsReceiptController.getAll)
  .post(...goodsReceiptValidation.create, validate, goodsReceiptController.create);

router
  .route("/:id")
  .get(...goodsReceiptValidation.getById, validate, goodsReceiptController.getById)
  .put(...goodsReceiptValidation.update, validate, goodsReceiptController.update)
  .delete(...goodsReceiptValidation.delete, validate, goodsReceiptController.delete);

router.post("/:id/confirm", goodsReceiptController.confirm);
router.post("/:id/complete", goodsReceiptController.complete);

module.exports = router;
