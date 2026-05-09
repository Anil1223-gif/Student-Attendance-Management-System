const express = require("express");
const router = express.Router();
const { protect } = require("../../middleware/authMiddleware");
const {
  assignShift,
  getAllAssignments,
  updateAssignment,
  deleteAssignment,
  createShiftRequest,
  getShiftRequests,
  reviewShiftRequest,
  getEmployeeCurrentShift,
  getEmployeeWeeklySchedule,
  getDepartments, // ← ADD THIS
} = require("../../controllers/shiftController");

// ============================================
// ADMIN ROUTES - Shift Assignments
// ============================================

router.post("/assign", protect, assignShift);
router.get("/assignments", protect, getAllAssignments);
router.put("/assignment/:id", protect, updateAssignment);
router.delete("/assignment/:id", protect, deleteAssignment);

// ← ADD THIS NEW ROUTE
// @route   GET /api/shift/departments
// @desc    Get all unique departments from registered employees
// @access  Private (Admin only)
router.get("/departments", protect, getDepartments);

// ============================================
// EMPLOYEE ROUTES - Shift Requests
// ============================================

router.post("/request", protect, createShiftRequest);
router.get("/requests", protect, getShiftRequests);
router.put("/request/:id/review", protect, reviewShiftRequest);

// ============================================
// EMPLOYEE SCHEDULE ROUTES
// ============================================

router.get("/employee/current", protect, getEmployeeCurrentShift);
router.get("/employee/weekly", protect, getEmployeeWeeklySchedule);

module.exports = router;
