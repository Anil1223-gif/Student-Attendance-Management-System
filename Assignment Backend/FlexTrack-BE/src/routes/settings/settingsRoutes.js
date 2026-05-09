const express = require("express");
const router = express.Router();
const {
  getProfile,
  updateProfileImage,
  updateCompanyInfo,
  changePassword,

  getEmploymentDetails,
} = require("../../controllers/settingsController");
const { protect } = require("../../middleware/authMiddleware");

// All routes require authentication
router.use(protect);

// Profile routes
router.get("/profile", getProfile);
router.put("/profile-image", updateProfileImage);

// Company information (Admin only)
router.put("/company", updateCompanyInfo);

// Password
router.put("/password", changePassword);

// Notification preferences

// Employment details (Employee only)
router.get("/employment", getEmploymentDetails);

module.exports = router;
