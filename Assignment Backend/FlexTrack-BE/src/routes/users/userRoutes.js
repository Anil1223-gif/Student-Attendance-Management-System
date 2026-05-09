const express = require("express");
const router = express.Router();
const {
  getUserCounts,
  getAllTeachers,
  getAllStudents,
} = require("../../controllers/userController");

const { protect } = require("../../middleware/authMiddleware");
const { authorize } = require("../../middleware/roleMiddleware");

// @route   GET /api/users/count
// @desc    Get counts of teachers and students
// @access  Private
router.get("/count", protect, getUserCounts);

// @route   GET /api/users/teachers
// @desc    Get all teachers
// @access  Private (Admin only)
router.get("/teachers", protect, authorize("admin"), getAllTeachers);

// @route   GET /api/users/students
// @desc    Get all students
// @access  Private (Admin only)
router.get("/students", protect, authorize("admin"), getAllStudents);

module.exports = router;
