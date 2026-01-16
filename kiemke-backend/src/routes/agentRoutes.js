const express = require("express");
const router = express.Router();
const agentController = require("../controllers/agentController");
const { protect } = require("../middleware/authMiddleware");
const { agentValidation, validate } = require("../middleware/validator");

router.use(protect);

router
  .route("/")
  .get(...agentValidation.getAll, validate, agentController.getAll)
  .post(...agentValidation.create, validate, agentController.create);

router
  .route("/:id")
  .get(...agentValidation.getById, validate, agentController.getById)
  .put(...agentValidation.update, validate, agentController.update)
  .delete(...agentValidation.delete, validate, agentController.delete);

module.exports = router;
