const express = require("express");
const router = express.Router();
const productController = require("../controllers/productController");
const { protect } = require("../middleware/authMiddleware");
const productValidation = require("../middleware/validator").productValidation;

router.use(protect);

router
  .route("/")
  .get(productValidation.getAll, productController.getAll)
  .post(productValidation.create, productController.create);

router
  .route("/:id")
  .get(productValidation.getById, productController.getById)
  .put(productValidation.update, productController.update)
  .delete(productValidation.delete, productController.delete);

module.exports = router;
