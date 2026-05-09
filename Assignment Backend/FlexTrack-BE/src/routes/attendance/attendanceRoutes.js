const express = require("express");
const router = express.Router();
const {
  // Teacher & Student routes
  markAttendance,
  getTodayStatus,
  getWeeklyStats,
  getMyAttendanceHistory,

  // All roles routes
  getAllAttendance,
  exportAttendanceCSV,

  // Admin routes
  getDashboardStats,
  getRecentActivities,
  getTodayAttendanceStats, // Add this
  getWeeklyAttendanceData, // Add this
  getTodayAttendance,
} = require("../../controllers/attendanceController");

const { protect } = require("../../middleware/authMiddleware");
const { authorize } = require("../../middleware/roleMiddleware");

// ============================================
// TEACHER & STUDENT ROUTES
// ============================================

// Mark attendance
router.post("/mark", protect, authorize("teacher", "student"), markAttendance);

// Get today's status
router.get(
  "/today-status",
  protect,
  authorize("teacher", "student"),
  getTodayStatus
);

// Get attendance history
router.get(
  "/my-history",
  protect,
  authorize("teacher", "student"),
  getMyAttendanceHistory
);

// ============================================
// ALL ROLES ROUTES
// ============================================

// Weekly statistics (accessible by all)
router.get("/weekly-stats", protect, getWeeklyStats);

// List attendance (filtered by role)
router.get("/list", protect, getAllAttendance);

// Export CSV (accessible by all)
router.get("/export-csv", protect, exportAttendanceCSV);

// ============================================
// ADMIN ONLY ROUTES
// ============================================
// Add these routes to your existing routes/attendance.js file

// ============================================
// ADD THESE NEW ROUTES
// ============================================

// Today's attendance statistics (for dashboard cards)
router.get("/stats/today", protect, getTodayAttendanceStats);

// Weekly attendance data (for the chart)
router.get("/weekly", protect, getWeeklyAttendanceData);

// Today's attendance records
router.get("/today", protect, getTodayAttendance);
// Dashboard statistics
router.get("/dashboard-stats", protect, authorize("admin"), getDashboardStats);

// Recent activities
router.get(
  "/recent-activities",
  protect,
  authorize("admin"),
  getRecentActivities
);

module.exports = router;
