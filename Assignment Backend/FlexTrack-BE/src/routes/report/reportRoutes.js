const express = require("express");
const router = express.Router();
const { protect } = require("../../middleware/authMiddleware");
const {
  getAttendanceReport,
  getProductivityReport,
  exportReport,
} = require("../../controllers/reportController");

// All routes require authentication
router.use(protect);

// Get specific report data (for modals)
router.get("/attendance", getAttendanceReport);
router.get("/productivity", getProductivityReport);

// Export report
router.get("/export", exportReport);

module.exports = router;
