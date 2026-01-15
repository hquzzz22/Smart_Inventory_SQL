const express = require("express");
const router = express.Router();
const categoryController = require("../controllers/categoryController");
const { protect } = require("../middleware/authMiddleware");
const categoryValidation =
  require("../middleware/validator").categoryValidation;

router.use(protect);

router
  .route("/")
  .get(categoryValidation.getAll, categoryController.getAll)
  .post(categoryValidation.create, categoryController.create);

router
  .route("/:id")
  .get(categoryValidation.getById, categoryController.getById)
  .put(categoryValidation.update, categoryController.update)
  .delete(categoryValidation.delete, categoryController.delete);

module.exports = router;
