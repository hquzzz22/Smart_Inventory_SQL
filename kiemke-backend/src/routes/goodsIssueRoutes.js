const express = require("express");
const router = express.Router();
const goodsIssueController = require("../controllers/goodsIssueController");
const { protect } = require("../middleware/authMiddleware");
const { goodsIssueValidation, validate } = require("../middleware/validator");

router.use(protect);

router
  .route("/")
  .get(...goodsIssueValidation.getAll, validate, goodsIssueController.getAll)
  .post(...goodsIssueValidation.create, validate, goodsIssueController.create);

router
  .route("/:id")
  .get(...goodsIssueValidation.getById, validate, goodsIssueController.getById)
  .put(...goodsIssueValidation.update, validate, goodsIssueController.update)
  .delete(...goodsIssueValidation.delete, validate, goodsIssueController.delete);

router.post("/:id/approve", goodsIssueController.approve);
router.post("/:id/complete", goodsIssueController.complete);

module.exports = router;
