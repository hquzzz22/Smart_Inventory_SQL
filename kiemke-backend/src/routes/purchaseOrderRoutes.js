const express = require("express");
const router = express.Router();
const purchaseOrderController = require("../controllers/purchaseOrderController");
const { protect } = require("../middleware/authMiddleware");
const { purchaseOrderValidation, validate } = require("../middleware/validator");

router.use(protect);

router
  .route("/")
  .get(...purchaseOrderValidation.getAll, validate, purchaseOrderController.getAll)
  .post(...purchaseOrderValidation.create, validate, purchaseOrderController.create);

router
  .route("/:id")
  .get(...purchaseOrderValidation.getById, validate, purchaseOrderController.getById)
  .put(...purchaseOrderValidation.update, validate, purchaseOrderController.update)
  .delete(...purchaseOrderValidation.delete, validate, purchaseOrderController.delete);

router
  .route("/:id/approve")
  .post(purchaseOrderController.approve);

module.exports = router;
