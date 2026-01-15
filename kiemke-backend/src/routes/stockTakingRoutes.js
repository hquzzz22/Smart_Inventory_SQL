const express = require("express");
const router = express.Router();
const stockTakingController = require("../controllers/stockTakingController");
const { protect } = require("../middleware/authMiddleware");
const stockTakingValidation =
  require("../middleware/validator").stockTakingValidation;

router.use(protect);

router
  .route("/")
  .get(stockTakingValidation.getAll, stockTakingController.getAll)
  .post(stockTakingValidation.create, stockTakingController.create);

router
  .route("/:id")
  .get(stockTakingValidation.getById, stockTakingController.getById)
  .put(stockTakingValidation.update, stockTakingController.update)
  .delete(stockTakingValidation.delete, stockTakingController.delete);

module.exports = router;
