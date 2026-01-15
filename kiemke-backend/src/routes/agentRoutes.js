const express = require("express");
const router = express.Router();
const agentController = require("../controllers/agentController");
const { protect } = require("../middleware/authMiddleware");
const agentValidation = require("../middleware/validator").agentValidation;

router.use(protect);

router
  .route("/")
  .get(agentValidation.getAll, agentController.getAll)
  .post(agentValidation.create, agentController.create);

router
  .route("/:id")
  .get(agentValidation.getById, agentController.getById)
  .put(agentValidation.update, agentController.update)
  .delete(agentValidation.delete, agentController.delete);

module.exports = router;
