const express = require("express");
const router = express.Router();
const goodsIssueController = require("../controllers/goodsIssueController");
const { protect } = require("../middleware/authMiddleware");
const goodsIssueValidation =
  require("../middleware/validator").goodsIssueValidation;

router.use(protect);

router
  .route("/")
  .get(goodsIssueValidation.getAll, goodsIssueController.getAll)
  .post(goodsIssueValidation.create, goodsIssueController.create);

router
  .route("/:id")
  .get(goodsIssueValidation.getById, goodsIssueController.getById)
  .put(goodsIssueValidation.update, goodsIssueController.update)
  .delete(goodsIssueValidation.delete, goodsIssueController.delete);

router.post("/:id/approve", goodsIssueController.approve);
router.post("/:id/complete", goodsIssueController.complete);

module.exports = router;
