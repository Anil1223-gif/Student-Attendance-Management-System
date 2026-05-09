const express = require("express");
const router = express.Router();
const {
  submitLeaveRequest,
  getAllLeaves,
  updateLeaveStatus,
  deleteLeave,
} = require("../../controllers/leaveController");

const { protect } = require("../../middleware/authMiddleware");
const { authorize } = require("../../middleware/roleMiddleware");

// @route   POST /api/leaves/submit
// @desc    Submit leave request
// @access  Private (Teacher & Student)
router.post(
  "/submit",
  protect,
  authorize("teacher", "student"),
  submitLeaveRequest
);

// @route   GET /api/leaves/list
// @desc    Get all leave requests (filtered by role)
// @access  Private
router.get("/list", protect, getAllLeaves);

// @route   PUT /api/leaves/:id
// @desc    Update leave status
// @access  Private (Admin only)
router.put("/:id", protect, authorize("admin"), updateLeaveStatus);

// @route   DELETE /api/leaves/:id
// @desc    Delete leave request
// @access  Private
router.delete("/:id", protect, deleteLeave);

module.exports = router;
