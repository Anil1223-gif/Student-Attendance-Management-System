const Leave = require("../models/Leave");
const User = require("../models/User");
const Teacher = require("../models/Teacher");
const Student = require("../models/Student");
const { sendSuccess, sendError } = require("../utils/response");

// @desc    Submit leave request
// @route   POST /api/leaves/submit
// @access  Private (Teacher & Student)
exports.submitLeaveRequest = async (req, res) => {
  try {
    // ✅ Check all three models
    let user = await User.findById(req.user.id);
    let userModel = "User";

    if (!user) {
      user = await Teacher.findById(req.user.id);
      userModel = "Teacher";
    }

    if (!user) {
      user = await Student.findById(req.user.id);
      userModel = "Student";
    }

    if (!user || (user.userRole !== "teacher" && user.userRole !== "student")) {
      return sendError(
        res,
        403,
        "Only teachers and students can submit leave requests"
      );
    }

    const { startDate, endDate, leaveType, reason } = req.body;

    if (!startDate || !endDate || !leaveType || !reason) {
      return sendError(res, 400, "Please provide all required fields");
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (end < start) {
      return sendError(res, 400, "End date must be after start date");
    }

    // Calculate total days
    const diffTime = Math.abs(end - start);
    const totalDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

    const leave = await Leave.create({
      userId: user._id,
      userModel: userModel,
      userName: user.name,
      userRole: user.userRole,
      schoolEmail: user.schoolEmail,
      startDate: start,
      endDate: end,
      totalDays,
      leaveType,
      reason,
      status: "Pending",
    });

    return sendSuccess(res, 201, "Leave request submitted successfully", {
      leave,
    });
  } catch (error) {
    console.error("Submit leave error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Get all leave requests
// @route   GET /api/leaves/list
// @access  Private
exports.getAllLeaves = async (req, res) => {
  try {
    // ✅ Check all three models
    let user = await User.findById(req.user.id);

    if (!user) {
      user = await Teacher.findById(req.user.id);
    }

    if (!user) {
      user = await Student.findById(req.user.id);
    }

    if (!user) {
      return sendError(res, 404, "User not found");
    }

    const { status, startDate, endDate } = req.query;

    let query = {};

    // If teacher/student, only get their own leaves
    if (user.userRole === "teacher" || user.userRole === "student") {
      query.userId = user._id;
    } else {
      // Admin gets all leaves for their school
      query.schoolEmail = user.schoolEmail;
    }

    if (status && status !== "All") {
      query.status = status;
    }

    if (startDate && endDate) {
      query.startDate = { $gte: new Date(startDate) };
      query.endDate = { $lte: new Date(endDate) };
    }

    const leaves = await Leave.find(query)
      .populate("userId", "name email userRole class section")
      .sort({ createdAt: -1 });

    return sendSuccess(res, 200, "Leave requests retrieved successfully", {
      leaves,
      count: leaves.length,
    });
  } catch (error) {
    console.error("Get leaves error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Update leave status (Admin only)
// @route   PUT /api/leaves/:id
// @access  Private (Admin only)
exports.updateLeaveStatus = async (req, res) => {
  try {
    // ✅ Check all three models
    let admin = await User.findById(req.user.id);

    if (!admin) {
      admin = await Teacher.findById(req.user.id);
    }

    if (!admin) {
      admin = await Student.findById(req.user.id);
    }

    if (!admin || admin.userRole !== "admin") {
      return sendError(res, 403, "Access denied. Admin only.");
    }

    const { status, adminNotes } = req.body;

    if (!status || !["Approved", "Rejected", "Pending"].includes(status)) {
      return sendError(res, 400, "Invalid status");
    }

    const leave = await Leave.findById(req.params.id);

    if (!leave) {
      return sendError(res, 404, "Leave request not found");
    }

    if (leave.schoolEmail !== admin.schoolEmail) {
      return sendError(res, 403, "Not authorized to update this leave request");
    }

    leave.status = status;
    if (adminNotes) {
      leave.adminNotes = adminNotes;
    }

    await leave.save();

    const updatedLeave = await Leave.findById(leave._id).populate(
      "userId",
      "name email userRole class section"
    );

    return sendSuccess(res, 200, "Leave status updated successfully", {
      leave: updatedLeave,
    });
  } catch (error) {
    console.error("Update leave error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Delete leave request
// @route   DELETE /api/leaves/:id
// @access  Private
exports.deleteLeave = async (req, res) => {
  try {
    // ✅ Check all three models
    let user = await User.findById(req.user.id);

    if (!user) {
      user = await Teacher.findById(req.user.id);
    }

    if (!user) {
      user = await Student.findById(req.user.id);
    }

    if (!user) {
      return sendError(res, 404, "User not found");
    }

    const leave = await Leave.findById(req.params.id);

    if (!leave) {
      return sendError(res, 404, "Leave request not found");
    }

    // Check authorization
    if (
      user.userRole !== "admin" &&
      leave.userId.toString() !== user._id.toString()
    ) {
      return sendError(res, 403, "Not authorized to delete this leave request");
    }

    if (leave.schoolEmail !== user.schoolEmail) {
      return sendError(res, 403, "Not authorized to delete this leave request");
    }

    await leave.deleteOne();

    return sendSuccess(res, 200, "Leave request deleted successfully");
  } catch (error) {
    console.error("Delete leave error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};
