const express = require("express");
const router = express.Router();
const workshopController = require("../controllers/workshopController");
const { protect } = require("../middleware/authMiddleware");
const { workshopValidation, validate } = require("../middleware/validator");

router.use(protect);

router
  .route("/")
  .get(...workshopValidation.getAll, validate, workshopController.getAll)
  .post(...workshopValidation.create, validate, workshopController.create);

router
  .route("/:id")
  .get(...workshopValidation.getById, validate, workshopController.getById)
  .put(...workshopValidation.update, validate, workshopController.update)
  .delete(...workshopValidation.delete, validate, workshopController.delete);

module.exports = router;
