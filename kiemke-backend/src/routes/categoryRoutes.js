const express = require("express");
const router = express.Router();
const categoryController = require("../controllers/categoryController");
const { protect } = require("../middleware/authMiddleware");
const { categoryValidation, validate } = require("../middleware/validator");

router.use(protect);

router
  .route("/")
  .get(...categoryValidation.getAll, validate, categoryController.getAll)
  .post(...categoryValidation.create, validate, categoryController.create);

router
  .route("/:id")
  .get(...categoryValidation.getById, validate, categoryController.getById)
  .put(...categoryValidation.update, validate, categoryController.update)
  .delete(...categoryValidation.delete, validate, categoryController.delete);

module.exports = router;
