const express = require("express");
const router = express.Router();
const supplierController = require("../controllers/supplierController");
const { protect } = require("../middleware/authMiddleware");
const { supplierValidation, validate } = require("../middleware/validator");

router.use(protect);

router
  .route("/")
  .get(...supplierValidation.getAll, validate, supplierController.getAll)
  .post(...supplierValidation.create, validate, supplierController.create);

router
  .route("/:id")
  .get(...supplierValidation.getById, validate, supplierController.getById)
  .put(...supplierValidation.update, validate, supplierController.update)
  .delete(...supplierValidation.delete, validate, supplierController.delete);

module.exports = router;
