const express = require("express");
const router = express.Router();
const {
  registerAdmin,
  registerTeacher,
  registerStudent,
  login,
  getMe,
  verifyAdmin,
  checkMainAdmin,
  forgotPassword,
  resetPassword,
} = require("../../controllers/authController");
const { protect } = require("../../middleware/authMiddleware");

// Public routes
router.post("/register-admin", registerAdmin);
router.post("/register-teacher", registerTeacher);
router.post("/register-student", registerStudent);
router.post("/login", login);
router.post("/verify-admin", verifyAdmin);
router.get("/check-main-admin", checkMainAdmin);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password/:resetToken", resetPassword);

// Protected routes
router.get("/me", protect, getMe);

module.exports = router;
