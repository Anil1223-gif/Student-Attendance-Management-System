const express = require("express");
const router = express.Router();
const {
  getOverviewStats,
  getAttendanceTrend,
  getDepartmentAttendance,
  getRecentAttendance,
} = require("../../controllers/overviewController");
const { protect } = require("../../middleware/authMiddleware");
const { authorize } = require("../../middleware/roleMiddleware");

// Stats route accessible by both admin and employee
router.get("/stats", protect, getOverviewStats);

// Admin-only routes
router.get(
  "/attendance-trend",
  protect,
  authorize("admin"),
  getAttendanceTrend
);
router.get(
  "/department-attendance",
  protect,
  authorize("admin"),
  getDepartmentAttendance
);
router.get(
  "/recent-attendance",
  protect,
  authorize("admin"),
  getRecentAttendance
);

module.exports = router;
