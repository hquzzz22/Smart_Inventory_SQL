const express = require("express");
const router = express.Router();
const supplierController = require("../controllers/supplierController");
const { protect } = require("../middleware/authMiddleware");
const supplierValidation =
  require("../middleware/validator").supplierValidation;

router.use(protect);

router
  .route("/")
  .get(supplierValidation.getAll, supplierController.getAll)
  .post(supplierValidation.create, supplierController.create);

router
  .route("/:id")
  .get(supplierValidation.getById, supplierController.getById)
  .put(supplierValidation.update, supplierController.update)
  .delete(supplierValidation.delete, supplierController.delete);

module.exports = router;
