const express = require("express");
const router = express.Router();
const productController = require("../controllers/productController");
const { protect } = require("../middleware/authMiddleware");
const { productValidation, validate } = require("../middleware/validator");

router.use(protect);

router
  .route("/")
  .get(...productValidation.getAll, validate, productController.getAll)
  .post(...productValidation.create, validate, productController.create);

router
  .route("/:id")
  .get(...productValidation.getById, validate, productController.getById)
  .put(...productValidation.update, validate, productController.update)
  .delete(...productValidation.delete, validate, productController.delete);

module.exports = router;
