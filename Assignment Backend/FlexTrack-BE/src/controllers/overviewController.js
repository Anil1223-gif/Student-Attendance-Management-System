// controllers/overviewController.js
const Attendance = require("../models/Attendance");
const Employee = require("../models/Employee");
const User = require("../models/User");
const { sendSuccess, sendError } = require("../utils/response");

// @desc    Get dashboard overview stats (Admin & Employee)
// @route   GET /api/overview/stats
// @access  Private
exports.getOverviewStats = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return sendError(res, 404, "User not found");
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (user.userRole === "admin") {
      // ADMIN STATS
      const totalEmployees = await Employee.countDocuments({
        companyEmail: user.companyEmail,
        isActive: true,
      });

      const todayAttendance = await Attendance.find({
        companyEmail: user.companyEmail,
        date: {
          $gte: today,
          $lt: tomorrow,
        },
      });

      const todayPresent = todayAttendance.filter(
        (a) => a.status === "Present" || a.status === "Late"
      ).length;

      const todayAbsent = totalEmployees - todayPresent;
      const presentPercentage =
        totalEmployees > 0
          ? Math.round((todayPresent / totalEmployees) * 100)
          : 0;

      return sendSuccess(res, 200, "Admin stats retrieved successfully", {
        stats: {
          totalEmployees,
          todayPresent,
          todayAbsent,
          presentPercentage,
        },
        userRole: "admin",
      });
    } else if (user.userRole === "employee") {
      // EMPLOYEE STATS
      const employee = await Employee.findOne({
        email: user.email,
        companyEmail: user.companyEmail,
        isActive: true,
      });

      if (!employee) {
        return sendError(res, 404, "Employee record not found");
      }

      // Get weekly hours
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

      const weekAttendance = await Attendance.find({
        employeeId: employee._id,
        date: {
          $gte: oneWeekAgo,
          $lte: today,
        },
        status: { $in: ["Present", "Late"] },
      });

      let totalMinutes = 0;
      weekAttendance.forEach((record) => {
        if (record.workDuration && record.workDuration !== "-") {
          const match = record.workDuration.match(/(\d+)h\s*(\d+)m/);
          if (match) {
            totalMinutes += parseInt(match[1]) * 60 + parseInt(match[2]);
          }
        }
      });

      const hours = Math.floor(totalMinutes / 60);
      const minutes = totalMinutes % 60;

      const weeklyHours = employee.weeklyHours
        ? `${hours}h ${minutes}m / ${employee.weeklyHours}h target`
        : `${hours}h ${minutes}m`;

      const shiftMap = {
        morning: "Morning (6 AM - 2 PM)",
        afternoon: "Afternoon (2 PM - 10 PM)",
        evening: "Evening (10 PM - 6 AM)",
      };

      const currentShift =
        employee.customShift ||
        shiftMap[employee.shift] ||
        employee.shift ||
        "Not Set";

      return sendSuccess(res, 200, "Employee stats retrieved successfully", {
        stats: {
          weeklyHours,
          weeklyTarget: employee.weeklyHours || 0,
          currentShift,
          customShift: employee.customShift || null,
          daysPresent: weekAttendance.length,
        },
        userRole: "employee",
      });
    }

    return sendError(res, 403, "Invalid user role");
  } catch (error) {
    console.error("Get overview stats error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Get attendance trend for charts
// @route   GET /api/overview/attendance-trend
// @access  Private (Admin only)
exports.getAttendanceTrend = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user || user.userRole !== "admin") {
      return sendError(res, 403, "Access denied. Admin only.");
    }

    const { days = 7 } = req.query;
    const daysCount = parseInt(days);

    const today = new Date();
    const startDate = new Date(today);
    startDate.setDate(startDate.getDate() - daysCount);
    startDate.setHours(0, 0, 0, 0);

    const attendanceRecords = await Attendance.find({
      companyEmail: user.companyEmail,
      date: {
        $gte: startDate,
        $lte: today,
      },
    });

    // Group by date
    const trendData = [];
    for (let i = daysCount - 1; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);

      const nextDay = new Date(date);
      nextDay.setDate(nextDay.getDate() + 1);

      const dayRecords = attendanceRecords.filter((record) => {
        const recordDate = new Date(record.date);
        return recordDate >= date && recordDate < nextDay;
      });

      const present = dayRecords.filter(
        (r) => r.status === "Present" || r.status === "Late"
      ).length;
      const absent = dayRecords.filter((r) => r.status === "Absent").length;
      const late = dayRecords.filter((r) => r.status === "Late").length;

      trendData.push({
        date: date.toISOString().split("T")[0],
        present,
        absent,
        late,
      });
    }

    return sendSuccess(res, 200, "Attendance trend retrieved", {
      trend: trendData,
    });
  } catch (error) {
    console.error("Get attendance trend error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Get department-wise attendance
// @route   GET /api/overview/department-attendance
// @access  Private (Admin only)
exports.getDepartmentAttendance = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user || user.userRole !== "admin") {
      return sendError(res, 403, "Access denied. Admin only.");
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const employees = await Employee.find({
      companyEmail: user.companyEmail,
      isActive: true,
    });

    const todayAttendance = await Attendance.find({
      companyEmail: user.companyEmail,
      date: {
        $gte: today,
        $lt: tomorrow,
      },
    }).populate("employeeId", "specificRole");

    // Group by department
    const deptMap = new Map();

    employees.forEach((emp) => {
      const dept = emp.specificRole || "Unassigned";
      if (!deptMap.has(dept)) {
        deptMap.set(dept, { total: 0, present: 0, absent: 0 });
      }
      deptMap.get(dept).total++;
    });

    todayAttendance.forEach((record) => {
      const dept = record.employeeId?.specificRole || "Unassigned";
      if (deptMap.has(dept)) {
        if (record.status === "Present" || record.status === "Late") {
          deptMap.get(dept).present++;
        } else {
          deptMap.get(dept).absent++;
        }
      }
    });

    const departments = Array.from(deptMap.entries()).map(([dept, data]) => ({
      department: dept,
      total: data.total,
      present: data.present,
      absent: data.absent,
      presentPercentage:
        data.total > 0 ? Math.round((data.present / data.total) * 100) : 0,
    }));

    return sendSuccess(res, 200, "Department attendance retrieved", {
      departments,
    });
  } catch (error) {
    console.error("Get department attendance error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Get recent attendance records
// @route   GET /api/overview/recent-attendance
// @access  Private (Admin only)
exports.getRecentAttendance = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user || user.userRole !== "admin") {
      return sendError(res, 403, "Access denied. Admin only.");
    }

    const { limit = 10 } = req.query;

    const attendance = await Attendance.find({
      companyEmail: user.companyEmail,
    })
      .populate("employeeId", "name email specificRole profileImage")
      .sort({ date: -1, checkIn: -1 })
      .limit(parseInt(limit));

    return sendSuccess(res, 200, "Recent attendance retrieved", {
      attendance,
    });
  } catch (error) {
    console.error("Get recent attendance error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};
