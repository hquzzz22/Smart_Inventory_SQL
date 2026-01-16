const express = require("express");
const router = express.Router();
const userController = require("../controllers/userController");
const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");
const { userValidation, validate } = require("../middleware/validator");

// Tất cả routes đều cần đăng nhập và quyền ADMIN
router.use(protect);
router.use(authorize("ADMIN"));

router
  .route("/")
  .get(...userValidation.getAll, validate, userController.getAll)
  .post(...userValidation.create, validate, userController.create);

router
  .route("/:id")
  .get(...userValidation.getById, validate, userController.getById)
  .put(...userValidation.update, validate, userController.update)
  .delete(...userValidation.delete, validate, userController.delete);

module.exports = router;

