const express = require("express");
const router = express.Router();
const productionOrderController = require("../controllers/productionOrderController");
const { protect } = require("../middleware/authMiddleware");
const {
  productionOrderValidation,
  validate,
} = require("../middleware/validator");

router.use(protect);

router
  .route("/")
  .get(
    ...productionOrderValidation.getAll,
    validate,
    productionOrderController.getAll
  )
  .post(
    ...productionOrderValidation.create,
    validate,
    productionOrderController.create
  );

router
  .route("/:id")
  .get(
    ...productionOrderValidation.getById,
    validate,
    productionOrderController.getById
  )
  .put(
    ...productionOrderValidation.update,
    validate,
    productionOrderController.update
  )
  .delete(
    ...productionOrderValidation.delete,
    validate,
    productionOrderController.delete
  );

router.post(
  "/:id/approve",
  ...productionOrderValidation.getById,
  validate,
  productionOrderController.approve
);

router.post(
  "/:id/confirm-finished-product-input",
  ...productionOrderValidation.getById,
  validate,
  productionOrderController.confirmForFinishedProductInput
);

router.get(
  "/:id/goods-issues",
  ...productionOrderValidation.getById,
  validate,
  productionOrderController.getRelatedGoodsIssues
);

module.exports = router;
