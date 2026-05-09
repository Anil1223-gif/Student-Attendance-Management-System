const Attendance = require("../models/Attendance");
const User = require("../models/User");
const Teacher = require("../models/Teacher"); // ← Add this line
const Student = require("../models/Student"); // ← Add this line
const { sendSuccess, sendError } = require("../utils/response");
const Leave = require("../models/Leave");

// ============================================
// MARK ATTENDANCE (Teacher & Student)
// ============================================

// @desc    Mark attendance for today (Teachers & Students)
// @route   POST /api/attendance/mark
// @access  Private (Teacher & Student only)
exports.markAttendance = async (req, res) => {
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

    if (!user) {
      return sendError(
        res,
        404,
        `User not found for ID: ${req.user.id}. Please logout and login again.`
      );
    }

    if (user.userRole !== "teacher" && user.userRole !== "student") {
      return sendError(
        res,
        403,
        "Only teachers and students can mark attendance"
      );
    }

    // Check if already marked today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const existingAttendance = await Attendance.findOne({
      userId: user._id,
      date: {
        $gte: today,
        $lt: tomorrow,
      },
    });

    if (existingAttendance) {
      return sendError(
        res,
        400,
        "You have already marked attendance for today"
      );
    }

    // Create attendance record
    const attendance = await Attendance.create({
      userId: user._id,
      userModel: userModel, // ← Add this
      schoolEmail: user.schoolEmail,
      date: new Date(),
      markedAt: new Date(),
      status: "Present",
    });

    const populatedAttendance = await Attendance.findById(
      attendance._id
    ).populate({
      path: "userId",
      select: "name email userRole class section education department",
    });

    return sendSuccess(res, 201, "Attendance marked successfully", {
      attendance: populatedAttendance,
      markedAt: attendance.markedAt,
    });
  } catch (error) {
    console.error("Mark attendance error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Get today's attendance status
// @route   GET /api/attendance/today-status
// @access  Private (Teacher & Student only)
exports.getTodayStatus = async (req, res) => {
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

    if (user.userRole !== "teacher" && user.userRole !== "student") {
      return sendError(res, 403, "Only teachers and students can check status");
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const attendance = await Attendance.findOne({
      userId: user._id,
      date: {
        $gte: today,
        $lt: tomorrow,
      },
    }).populate("userId", "name email specificRole class section");

    if (!attendance) {
      return sendSuccess(res, 200, "No attendance marked for today", {
        hasMarkedToday: false,
        attendance: null,
      });
    }

    return sendSuccess(res, 200, "Attendance status retrieved", {
      hasMarkedToday: true,
      attendance: attendance,
      lastMarkedDate: attendance.markedAt,
    });
  } catch (error) {
    console.error("Get today status error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Get weekly attendance statistics
// @route   GET /api/attendance/weekly-stats
// @access  Private (All roles)
exports.getWeeklyStats = async (req, res) => {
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

    const today = new Date();
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    let query = {
      schoolEmail: user.schoolEmail,
      date: {
        $gte: sevenDaysAgo,
        $lte: today,
      },
    };

    // If teacher/student, only get their own data
    if (user.userRole === "teacher" || user.userRole === "student") {
      query.userId = user._id;
    }

    const attendanceRecords = await Attendance.find(query);

    const weekData = [];
    const daysOfWeek = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);

      const nextDay = new Date(date);
      nextDay.setDate(nextDay.getDate() + 1);

      const dayIndex = date.getDay();
      const adjustedIndex = dayIndex === 0 ? 6 : dayIndex - 1;

      const dayRecords = attendanceRecords.filter((record) => {
        const recordDate = new Date(record.date);
        return recordDate >= date && recordDate < nextDay;
      });

      const presentCount = dayRecords.filter(
        (r) => r.status === "Present"
      ).length;
      const absentCount =
        user.userRole === "admin"
          ? (await User.countDocuments({
              schoolEmail: user.schoolEmail,
              userRole: { $in: ["teacher", "student"] },
            })) - presentCount
          : presentCount === 0
          ? 1
          : 0;

      weekData.push({
        day: daysOfWeek[adjustedIndex],
        date: date.toISOString().split("T")[0],
        present: presentCount,
        absent: absentCount,
      });
    }

    return sendSuccess(res, 200, "Weekly statistics retrieved", {
      weekData,
      totalDays: 7,
    });
  } catch (error) {
    console.error("Get weekly stats error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Get user's attendance history
// @route   GET /api/attendance/my-history
// @access  Private (Teacher & Student only)
// @desc    Get user's attendance history
// @route   GET /api/attendance/my-history
// @access  Private (Teacher & Student only)
exports.getMyAttendanceHistory = async (req, res) => {
  try {
    // ✅ Check all three models (same as markAttendance)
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

    if (user.userRole !== "teacher" && user.userRole !== "student") {
      return sendError(res, 403, "Only teachers and students can access this");
    }

    const { days = 7 } = req.query;
    const daysCount = parseInt(days);

    const today = new Date();
    const startDate = new Date(today);
    startDate.setDate(startDate.getDate() - daysCount);
    startDate.setHours(0, 0, 0, 0);

    const attendanceRecords = await Attendance.find({
      userId: user._id,
      date: {
        $gte: startDate,
        $lte: today,
      },
    }).sort({ date: 1 });

    const attendanceData = [];
    for (let i = daysCount - 1; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);

      const dateStr = date.toLocaleDateString("en-US");
      const dayName = date.toLocaleDateString("en-US", { weekday: "short" });

      const record = attendanceRecords.find((r) => {
        const recordDate = new Date(r.date);
        recordDate.setHours(0, 0, 0, 0);
        return recordDate.getTime() === date.getTime();
      });

      attendanceData.push({
        day: daysCount > 14 ? date.getDate().toString() : dayName,
        date: dateStr,
        fullDate: date.toISOString(),
        present: record ? 1 : 0,
        status: record ? record.status : "Absent",
      });
    }

    return sendSuccess(res, 200, "Attendance history retrieved", {
      attendance: attendanceData,
      days: daysCount,
    });
  } catch (error) {
    console.error("Get attendance history error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// ============================================
// ADMIN ROUTES
// ============================================

// @desc    Get all attendance records
// @route   GET /api/attendance/list
// @access  Private (All roles - filtered by role)
// Add this to your existing getAllAttendance function
// Replace the existing function with this updated version
// Add these NEW functions to attendanceController.js

// @desc    Get weekly attendance data (for the chart)
// @route   GET /api/attendance/weekly
// @access  Private (All roles)

// @desc    Get today's attendance records
// @route   GET /api/attendance/today
// @access  Private (All roles)

// Add these at the END of your attendanceController.js file (before module.exports if you have one at the end)

// @desc    Get today's attendance statistics (for dashboard cards)
// @route   GET /api/attendance/stats/today
// @access  Private (All roles)
exports.getTodayAttendanceStats = async (req, res) => {
  try {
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

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Count today's present attendance
    const presentCount = await Attendance.countDocuments({
      schoolEmail: user.schoolEmail,
      date: { $gte: today, $lt: tomorrow },
      status: "Present",
    });

    // Get total teachers and students
    const totalTeachers = await User.countDocuments({
      schoolEmail: user.schoolEmail,
      userRole: "teacher",
    });

    const totalStudents = await User.countDocuments({
      schoolEmail: user.schoolEmail,
      userRole: "student",
    });

    const totalUsers = totalTeachers + totalStudents;
    const absentees = totalUsers - presentCount;

    return sendSuccess(res, 200, "Today's stats retrieved", {
      presentToday: presentCount,
      present: presentCount,
      totalPresent: presentCount,
      absentees: absentees,
      absent: absentees,
      totalAbsent: absentees,
      totalUsers: totalUsers,
    });
  } catch (error) {
    console.error("Get today stats error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Get weekly attendance data (for the chart)
// @route   GET /api/attendance/weekly
// @access  Private (All roles)
exports.getWeeklyAttendanceData = async (req, res) => {
  try {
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

    const today = new Date();
    today.setHours(23, 59, 59, 999);

    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    // Get all attendance records for the last 7 days
    const attendanceRecords = await Attendance.find({
      schoolEmail: user.schoolEmail,
      date: { $gte: sevenDaysAgo, $lte: today },
    });

    // Get total users count
    const totalUsers = await User.countDocuments({
      schoolEmail: user.schoolEmail,
      userRole: { $in: ["teacher", "student"] },
    });

    const weekData = [];
    const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    // Generate data for last 7 days
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);

      const nextDay = new Date(date);
      nextDay.setDate(nextDay.getDate() + 1);

      const dayIndex = date.getDay();

      // Count present for this day
      const dayRecords = attendanceRecords.filter((record) => {
        const recordDate = new Date(record.date);
        return recordDate >= date && recordDate < nextDay;
      });

      const presentCount = dayRecords.filter(
        (r) => r.status === "Present"
      ).length;

      const absentCount = totalUsers - presentCount;

      weekData.push({
        day: daysOfWeek[dayIndex],
        date: date.toISOString().split("T")[0],
        present: presentCount,
        absent: absentCount,
      });
    }

    return sendSuccess(res, 200, "Weekly attendance data retrieved", weekData);
  } catch (error) {
    console.error("Get weekly attendance error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Get today's attendance records
// @route   GET /api/attendance/today
// @access  Private (All roles)
exports.getTodayAttendance = async (req, res) => {
  try {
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

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const attendance = await Attendance.find({
      schoolEmail: user.schoolEmail,
      date: { $gte: today, $lt: tomorrow },
    }).populate("userId", "name email specificRole class section userRole");

    return sendSuccess(res, 200, "Today's attendance retrieved", {
      attendance: attendance,
    });
  } catch (error) {
    console.error("Get today attendance error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};
exports.getAllAttendance = async (req, res) => {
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

    const { startDate, endDate, status, userRole: filterRole } = req.query;

    let dateQuery = {};
    if (startDate && endDate) {
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);

      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);

      dateQuery = { $gte: start, $lte: end };
    }

    let attendance = [];
    let query = { schoolEmail: user.schoolEmail };

    if (startDate && endDate) {
      query.date = dateQuery;
    }

    if (status && status !== "All") {
      query.status = status;
    }

    if (user.userRole === "admin") {
      // ADMIN: Get BOTH teachers and students
      attendance = await Attendance.find(query)
        .populate({
          path: "userId",
          select: "name email userRole class section education department",
        })
        .sort({ date: -1 })
        .lean();
    } else if (user.userRole === "teacher" || user.userRole === "student") {
      // TEACHER & STUDENT: Only their own records
      query.userId = user._id;

      attendance = await Attendance.find(query)
        .populate({
          path: "userId",
          select: "name email userRole class section education department",
        })
        .sort({ date: -1 })
        .lean();
    } else {
      return sendError(res, 403, "Invalid user role");
    }

    return sendSuccess(res, 200, "Attendance records retrieved successfully", {
      attendance,
      count: attendance.length,
      userId: user._id.toString(),
      userRole: user.userRole,
    });
  } catch (error) {
    console.error("Get all attendance error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Export attendance records as CSV
// @route   GET /api/attendance/export-csv
// @access  Private (All roles)
exports.exportAttendanceCSV = async (req, res) => {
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

    const { startDate, endDate, status } = req.query;

    let dateQuery = {};
    if (startDate && endDate) {
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);

      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);

      dateQuery = { $gte: start, $lte: end };
    }

    let query = { schoolEmail: user.schoolEmail };

    if (startDate && endDate) {
      query.date = dateQuery;
    }

    if (status && status !== "All") {
      query.status = status;
    }

    // If teacher/student, only get their own data
    if (user.userRole === "teacher" || user.userRole === "student") {
      query.userId = user._id;
    }

    const attendanceRecords = await Attendance.find(query)
      .populate("userId", "name email specificRole class section userRole")
      .sort({ date: -1 });

    const csvHeaders = [
      "Name",
      "Email",
      "Role",
      "Class",
      "Section",
      "Date",
      "Marked At",
      "Status",
    ];

    const csvRows = [
      csvHeaders.join(","),
      ...attendanceRecords.map((record) => {
        const formatDateTime = (date) => {
          if (!date) return "N/A";
          const d = new Date(date);
          return d.toLocaleString("en-US", {
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          });
        };

        return [
          `"${record.userId?.name || "Unknown"}"`,
          `"${record.userId?.email || "N/A"}"`,
          `"${record.userId?.userRole || "N/A"}"`,
          `"${record.userId?.class || "N/A"}"`,
          `"${record.userId?.section || "N/A"}"`,
          `"${new Date(record.date).toLocaleDateString("en-US")}"`,
          `"${formatDateTime(record.markedAt)}"`,
          `"${record.status}"`,
        ].join(",");
      }),
    ];

    const csvContent = csvRows.join("\n");

    const today = new Date().toISOString().split("T")[0];
    const filename = `attendance_${user.userRole}_${today}.csv`;

    res.setHeader("Content-Type", "text/csv;charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

    return res.status(200).send(csvContent);
  } catch (error) {
    console.error("Export CSV error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Get dashboard statistics
// @route   GET /api/attendance/dashboard-stats
// @access  Private (Admin only)
exports.getDashboardStats = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user || user.userRole !== "admin") {
      return sendError(res, 403, "Access denied. Admin only.");
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Get total teachers and students
    const totalTeachers = await User.countDocuments({
      schoolEmail: user.schoolEmail,
      userRole: "teacher",
    });

    const totalStudents = await User.countDocuments({
      schoolEmail: user.schoolEmail,
      userRole: "student",
    });

    // Get today's attendance
    const todayAttendance = await Attendance.find({
      schoolEmail: user.schoolEmail,
      date: { $gte: today, $lt: tomorrow },
    });

    const presentToday = todayAttendance.filter(
      (a) => a.status === "Present"
    ).length;
    const totalUsers = totalTeachers + totalStudents;
    const absentees = totalUsers - presentToday;
    const presentPercentage =
      totalUsers > 0 ? Math.round((presentToday / totalUsers) * 100) : 0;

    return sendSuccess(res, 200, "Dashboard stats retrieved", {
      totalTeachers,
      totalStudents,
      totalUsers,
      presentToday,
      absentees,
      presentPercentage,
    });
  } catch (error) {
    console.error("Get dashboard stats error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Get recent activities
// @route   GET /api/attendance/recent-activities
// @access  Private (Admin only)
exports.getRecentActivities = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user || user.userRole !== "admin") {
      return sendError(res, 403, "Access denied. Admin only.");
    }

    const today = new Date();
    const threeDaysAgo = new Date(today);
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

    // Get recent attendance records
    const recentAttendance = await Attendance.find({
      schoolEmail: user.schoolEmail,
      date: { $gte: threeDaysAgo },
    })
      .populate("userId", "name email userRole")
      .sort({ createdAt: -1 })
      .limit(10);

    // Get recent leaves
    const recentLeaves = await Leave.find({
      schoolEmail: user.schoolEmail,
      createdAt: { $gte: threeDaysAgo },
    })
      .sort({ createdAt: -1 })
      .limit(10);

    const activities = [];

    // Add attendance activities
    recentAttendance.forEach((record) => {
      activities.push({
        id: `att-${record._id}`,
        user: record.userId?.name || "Unknown",
        action: "marked attendance",
        time: formatTimeAgo(record.markedAt),
        type: "attendance",
        timestamp: record.markedAt,
      });
    });

    // Add leave activities
    recentLeaves.forEach((leave) => {
      let action = "submitted leave request";
      let type = "leave";

      if (leave.status === "Approved") {
        action = "leave approved";
        type = "admin";
      } else if (leave.status === "Rejected") {
        action = "leave rejected";
        type = "admin";
      }

      activities.push({
        id: `leave-${leave._id}`,
        user: leave.userName,
        action,
        time: formatTimeAgo(leave.createdAt),
        type,
        timestamp: leave.createdAt,
      });
    });

    activities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    const limitedActivities = activities.slice(0, 20);

    return sendSuccess(res, 200, "Recent activities retrieved", {
      activities: limitedActivities,
      count: limitedActivities.length,
    });
  } catch (error) {
    console.error("Get recent activities error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// Helper function
function formatTimeAgo(date) {
  const now = new Date();
  const diffMs = now - new Date(date);
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? "s" : ""} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
  return `${diffDays} day${diffDays > 1 ? "s" : ""} ago`;
}
