const express = require("express");
const router = express.Router();
const stockTakingController = require("../controllers/stockTakingController");
const { protect } = require("../middleware/authMiddleware");
const { stockTakingValidation, validate } = require("../middleware/validator");

router.use(protect);

router
  .route("/")
  .get(...stockTakingValidation.getAll, validate, stockTakingController.getAll)
  .post(...stockTakingValidation.create, validate, stockTakingController.create);

router
  .route("/:id")
  .get(...stockTakingValidation.getById, validate, stockTakingController.getById)
  .put(...stockTakingValidation.update, validate, stockTakingController.update)
  .delete(...stockTakingValidation.delete, validate, stockTakingController.delete);

module.exports = router;
