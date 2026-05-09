const User = require("../models/User");
const Teacher = require("../models/Teacher"); // ← Add this
const Student = require("../models/Student"); // ← Add this
const { sendSuccess, sendError } = require("../utils/response");

// @desc    Get user counts (teachers and students)
// @route   GET /api/users/count
// @access  Private
exports.getUserCounts = async (req, res) => {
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

    const teachers = await Teacher.countDocuments({
      schoolEmail: user.schoolEmail,
    });

    const students = await Student.countDocuments({
      schoolEmail: user.schoolEmail,
    });

    return sendSuccess(res, 200, "User counts retrieved", {
      teachers,
      students,
      total: teachers + students,
    });
  } catch (error) {
    console.error("Get user counts error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Get all teachers
// @route   GET /api/users/teachers
// @access  Private (Admin only)
exports.getAllTeachers = async (req, res) => {
  try {
    // ✅ Check all three models
    let user = await User.findById(req.user.id);

    if (!user) {
      user = await Teacher.findById(req.user.id);
    }

    if (!user) {
      user = await Student.findById(req.user.id);
    }

    if (!user || user.userRole !== "admin") {
      return sendError(res, 403, "Access denied. Admin only.");
    }

    const teachers = await Teacher.find({
      schoolEmail: user.schoolEmail,
    })
      .select(
        "name email department education yearsOfExperience salary currency"
      )
      .sort({ name: 1 });

    return sendSuccess(res, 200, "Teachers retrieved successfully", {
      teachers,
      count: teachers.length,
    });
  } catch (error) {
    console.error("Get teachers error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Get all students
// @route   GET /api/users/students
// @access  Private (Admin only)
exports.getAllStudents = async (req, res) => {
  try {
    // ✅ Check all three models
    let user = await User.findById(req.user.id);

    if (!user) {
      user = await Teacher.findById(req.user.id);
    }

    if (!user) {
      user = await Student.findById(req.user.id);
    }

    if (!user || user.userRole !== "admin") {
      return sendError(res, 403, "Access denied. Admin only.");
    }

    const students = await Student.find({
      schoolEmail: user.schoolEmail,
    })
      .select(
        "name email class section rollNumber dateOfBirth bloodGroup parentName parentPhone parentEmail"
      )
      .sort({ class: 1, section: 1, rollNumber: 1 });

    return sendSuccess(res, 200, "Students retrieved successfully", {
      students,
      count: students.length,
    });
  } catch (error) {
    console.error("Get students error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};
