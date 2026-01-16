const express = require("express");
const router = express.Router();
const warehouseController = require("../controllers/warehouseController");
const { protect } = require("../middleware/authMiddleware");
const { warehouseValidation, validate } = require("../middleware/validator");

router.use(protect);

router
  .route("/")
  .get(...warehouseValidation.getAll, validate, warehouseController.getAll)
  .post(...warehouseValidation.create, validate, warehouseController.create);

router
  .route("/:id")
  .get(...warehouseValidation.getById, validate, warehouseController.getById)
  .put(...warehouseValidation.update, validate, warehouseController.update)
  .delete(...warehouseValidation.delete, validate, warehouseController.delete);

module.exports = router;
