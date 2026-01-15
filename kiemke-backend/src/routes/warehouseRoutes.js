const express = require("express");
const router = express.Router();
const warehouseController = require("../controllers/warehouseController");
const { protect } = require("../middleware/authMiddleware");
const warehouseValidation =
  require("../middleware/validator").warehouseValidation;

router.use(protect);

router
  .route("/")
  .get(warehouseValidation.getAll, warehouseController.getAll)
  .post(warehouseValidation.create, warehouseController.create);

router
  .route("/:id")
  .get(warehouseValidation.getById, warehouseController.getById)
  .put(warehouseValidation.update, warehouseController.update)
  .delete(warehouseValidation.delete, warehouseController.delete);

module.exports = router;
