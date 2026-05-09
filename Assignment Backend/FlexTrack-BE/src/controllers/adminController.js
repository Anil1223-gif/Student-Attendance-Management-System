const User = require("../models/User");
const Employee = require("../models/Employee");
const { sendSuccess, sendError } = require("../utils/response");

// @access  Private (Admin only)
exports.getAllAdmins = async (req, res) => {
  try {
    const admins = await User.find()
      .select("-password")
      .sort({ createdAt: -1 });

    return sendSuccess(res, 200, "Admins retrieved successfully", {
      count: admins.length,
      admins,
    });
  } catch (error) {
    console.error("Get admins error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @route   GET /api/admin/main-admin

exports.getMainAdmin = async (req, res) => {
  try {
    const mainAdmin = await User.findOne({ isMainAdmin: true }).select(
      "-password"
    );

    if (!mainAdmin) {
      return sendError(res, 404, "No main admin found");
    }

    return sendSuccess(res, 200, "Main admin retrieved successfully", {
      admin: mainAdmin,
    });
  } catch (error) {
    console.error("Get main admin error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Get all employees
// @route   GET /api/admin/employees
// @access  Private (Admin only)
exports.getAllEmployees = async (req, res) => {
  try {
    const employees = await Employee.find()
      .select("-password")
      .populate("registeredBy", "name email")
      .sort({ createdAt: -1 });

    return sendSuccess(res, 200, "Employees retrieved successfully", {
      count: employees.length,
      employees,
    });
  } catch (error) {
    console.error("Get employees error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Get employee by ID
// @route   GET /api/admin/employees/:id
// @access  Private
exports.getEmployeeById = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id)
      .select("-password")
      .populate("registeredBy", "name email");

    if (!employee) {
      return sendError(res, 404, "Employee not found");
    }

    return sendSuccess(res, 200, "Employee retrieved successfully", {
      employee,
    });
  } catch (error) {
    console.error("Get employee error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

exports.resetAllData = async (req, res) => {
  try {
    await User.deleteMany({});
    await Employee.deleteMany({});

    return sendSuccess(res, 200, "All data deleted successfully", {
      message:
        "Database reset complete. You can now register a new main admin.",
    });
  } catch (error) {
    console.error("Reset data error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

exports.getStats = async (req, res) => {
  try {
    const adminCount = await User.countDocuments();
    const employeeCount = await Employee.countDocuments();
    const mainAdmin = await User.findOne({ isMainAdmin: true }).select(
      "name email"
    );

    return sendSuccess(res, 200, "Stats retrieved successfully", {
      stats: {
        totalAdmins: adminCount,
        totalEmployees: employeeCount,
        totalUsers: adminCount + employeeCount,
        mainAdmin: mainAdmin || null,
      },
    });
  } catch (error) {
    console.error("Get stats error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};
