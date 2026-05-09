// const Employee = require("../models/Employee");
// const User = require("../models/User");
// const { sendSuccess, sendError } = require("../utils/response");

// // @desc    Get employees based on user role
// // @route   GET /api/employees/list
// // @access  Private (Admin gets all, Employee gets only their own)
// exports.getAllEmployees = async (req, res) => {
//   try {
//     console.log("=== GET ALL EMPLOYEES CALLED ===");

//     // FIX: Check both User and Employee collections
//     let user = await User.findById(req.user.id);
//     let userType = "admin";

//     if (!user) {
//       user = await Employee.findById(req.user.id);
//       userType = "employee";
//     }

//     if (!user) {
//       console.log("User not found:", req.user.id);
//       return sendError(res, 404, "User not found");
//     }

//     console.log("User found:", {
//       id: user._id,
//       email: user.email,
//       role: user.userRole,
//       companyEmail: user.companyEmail,
//     });

//     let employees = [];

//     if (user.userRole === "admin") {
//       // ADMIN: Get ALL employees for their company
//       employees = await Employee.find({
//         companyEmail: user.companyEmail,
//         isActive: true,
//       })
//         .select(
//           "name email specificRole profileImage shift payType payAmount currency weeklyHours employmentType employmentDuration"
//         )
//         .sort({ name: 1 })
//         .lean();

//       console.log(
//         `Admin - Found ${employees.length} employees for company: ${user.companyEmail}`
//       );
//     } else if (user.userRole === "employee") {
//       // EMPLOYEE: Get ALL employees from their company (not just their own data)
//       employees = await Employee.find({
//         _id: user._id,
//         isActive: true,
//       })
//         .select(
//           "name email specificRole profileImage shift payType payAmount currency weeklyHours employmentType employmentDuration"
//         )
//         .sort({ name: 1 })
//         .lean();

//       console.log(
//         `Employee - Found ${employees.length} employees for company: ${user.companyEmail}`
//       );
//     } else {
//       return sendError(res, 403, "Invalid user role");
//     }

//     return sendSuccess(res, 200, "Employees retrieved successfully", {
//       employees,
//       count: employees.length,
//       userRole: user.userRole,
//     });
//   } catch (error) {
//     console.error("Get employees error:", error);
//     return sendError(res, 500, "Server error", error.message);
//   }
// };

// // @desc    Get total employee count for company
// // @route   GET /api/employees/count
// // @access  Private (Both Admin and Employee can see total count)
// exports.getEmployeesCount = async (req, res) => {
//   try {
//     console.log("=== GET EMPLOYEES COUNT CALLED ===");

//     let user = await User.findById(req.user.id);

//     if (!user) {
//       user = await Employee.findById(req.user.id);
//     }

//     if (!user) {
//       return sendError(res, 404, "User not found");
//     }

//     // Get ALL employees count for the company (for both admin and employee)
//     const count = await Employee.countDocuments({
//       companyEmail: user.companyEmail,
//       isActive: true,
//     });

//     console.log(`Total employees in company: ${count}`);

//     return sendSuccess(res, 200, "Employee count retrieved successfully", {
//       count,
//       userRole: user.userRole,
//     });
//   } catch (error) {
//     console.error("Get employee count error:", error);
//     return sendError(res, 500, "Server error", error.message);
//   }
// };

// // @desc    Get single employee by ID
// // @route   GET /api/employees/:id
// // @access  Private
// exports.getEmployeeById = async (req, res) => {
//   try {
//     const user = await User.findById(req.user.id);

//     if (!user) {
//       return sendError(res, 404, "User not found");
//     }

//     const employee = await Employee.findById(req.params.id);

//     if (!employee) {
//       return sendError(res, 404, "Employee not found");
//     }

//     // EMPLOYEE: Can only view their own data
//     if (user.userRole === "employee") {
//       // Check if the requested employee ID matches their own email
//       if (employee.email !== user.email) {
//         return sendError(
//           res,
//           403,
//           "Access denied. You can only view your own data."
//         );
//       }
//     }

//     // ADMIN: Can only view employees from their company
//     if (user.userRole === "admin") {
//       if (employee.companyEmail !== user.companyEmail) {
//         return sendError(
//           res,
//           403,
//           "Access denied. Employee not in your company."
//         );
//       }
//     }

//     return sendSuccess(res, 200, "Employee retrieved successfully", {
//       employee,
//     });
//   } catch (error) {
//     console.error("Get employee error:", error);
//     return sendError(res, 500, "Server error", error.message);
//   }
// };

// // @desc    Delete employee
// // @route   DELETE /api/employees/:emailOrId
// // @access  Private (Admin only)
// exports.deleteEmployee = async (req, res) => {
//   try {
//     console.log("=== DELETE EMPLOYEE CALLED ===");
//     console.log("Param received:", req.params.emailOrId);

//     const user = await User.findById(req.user.id);

//     if (!user || user.userRole !== "admin") {
//       return sendError(res, 403, "Access denied. Admin only.");
//     }

//     const identifier = req.params.id;
//     console.log("Identifier:", identifier);

//     let employee;

//     if (identifier.includes("@")) {
//       console.log("Searching by email:", identifier);
//       employee = await Employee.findOne({ email: identifier });
//     } else {
//       console.log("Searching by ID:", identifier);
//       employee = await Employee.findById(identifier);
//     }

//     if (!employee) {
//       console.log("Employee not found");
//       return sendError(res, 404, "Employee not found");
//     }

//     console.log("Employee found:", employee.email);

//     if (employee.companyEmail !== user.companyEmail) {
//       console.log("Company mismatch:", {
//         employeeCompany: employee.companyEmail,
//         adminCompany: user.companyEmail,
//       });
//       return sendError(res, 403, "Not authorized to delete this employee.");
//     }

//     // ✅ FIX: Hard delete using deleteOne()
//     await employee.deleteOne();

//     console.log("Employee permanently deleted successfully");

//     return sendSuccess(res, 200, "Employee deleted successfully");
//   } catch (error) {
//     console.error("Delete employee error:", error);
//     return sendError(res, 500, "Server error", error.message);
//   }
// };
// exports.updateEmployee = async (req, res) => {
//   try {
//     const user = await User.findById(req.user.id);

//     if (!user || user.userRole !== "admin") {
//       return sendError(res, 403, "Access denied. Admin only.");
//     }

//     const employee = await Employee.findById(req.params.id);

//     if (!employee) {
//       return sendError(res, 404, "Employee not found");
//     }

//     // Admin can only update employees from their company
//     if (employee.companyEmail !== user.companyEmail) {
//       return sendError(res, 403, "Not authorized to update this employee.");
//     }

//     const allowedUpdates = [
//       "name",
//       "specificRole",
//       "shift",
//       "payType",
//       "payAmount",
//       "currency",
//       "weeklyHours",
//       "employmentType",
//       "employmentDuration",
//       "isActive",
//       "onboardingNotes",
//     ];

//     allowedUpdates.forEach((field) => {
//       if (req.body[field] !== undefined) {
//         employee[field] = req.body[field];
//       }
//     });

//     await employee.save();

//     return sendSuccess(res, 200, "Employee updated successfully", {
//       employee,
//     });
//   } catch (error) {
//     console.error("Update employee error:", error);
//     return sendError(res, 500, "Server error", error.message);
//   }
// };

// // @desc    Delete employee
// // @route   DELETE /api/employees/:id
// // @access  Private (Admin only)

// // @desc    Export attendance records as CSV
// // @route   GET /api/attendance/export-csv
// // @access  Private (Admin gets all, Employee gets only their own)
// exports.exportAttendanceCSV = async (req, res) => {
//   try {
//     let user = await User.findById(req.user.id);
//     let userType = "admin";

//     if (!user) {
//       user = await Employee.findById(req.user.id);
//       userType = "employee";
//     }

//     if (!user) {
//       return sendError(res, 404, "User not found");
//     }

//     const { startDate, endDate, status } = req.query;

//     let dateQuery = {};
//     if (startDate && endDate) {
//       const start = new Date(startDate);
//       start.setHours(0, 0, 0, 0);

//       const end = new Date(endDate);
//       end.setHours(23, 59, 59, 999);

//       dateQuery = {
//         $gte: start,
//         $lte: end,
//       };
//     }

//     let query = { companyEmail: user.companyEmail };

//     if (startDate && endDate) {
//       query.date = dateQuery;
//     }

//     if (status && status !== "All") {
//       query.status = status;
//     }

//     // If employee, only get their own data
//     if (user.userRole === "employee") {
//       query.employeeId = user._id;
//     }

//     const attendanceRecords = await Attendance.find(query)
//       .populate("employeeId", "name email specificRole")
//       .sort({ date: -1 });

//     const csvHeaders = [
//       "Employee Name",
//       "Email",
//       "Department",
//       "Date",
//       "Check In",
//       "Check Out",
//       "Work Duration",
//       "Status",
//     ];

//     const csvRows = [
//       csvHeaders.join(","),
//       ...attendanceRecords.map((record) => {
//         const formatDateTime = (date) => {
//           if (!date) return "N/A";
//           const d = new Date(date);
//           return d.toLocaleString("en-US", {
//             year: "numeric",
//             month: "2-digit",
//             day: "2-digit",
//             hour: "2-digit",
//             minute: "2-digit",
//             hour12: true,
//           });
//         };

//         return [
//           `"${record.employeeId?.name || "Unknown"}"`,
//           `"${record.employeeId?.email || "N/A"}"`,
//           `"${record.employeeId?.specificRole || "Unassigned"}"`,
//           `"${new Date(record.date).toLocaleDateString("en-US")}"`,
//           `"${formatDateTime(record.checkIn)}"`,
//           `"${formatDateTime(record.checkOut)}"`,
//           `"${record.workDuration || "N/A"}"`,
//           `"${record.status}"`,
//         ].join(",");
//       }),
//     ];

//     const csvContent = csvRows.join("\n");

//     const today = new Date().toISOString().split("T")[0];
//     const filename = `attendance_${user.userRole}_${today}.csv`;

//     res.setHeader("Content-Type", "text/csv;charset=utf-8");
//     res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

//     return res.status(200).send(csvContent);
//   } catch (error) {
//     console.error("Export CSV error:", error);
//     return sendError(res, 500, "Server error", error.message);
//   }
// };

const Employee = require("../models/Employee");
const User = require("../models/User");
const { sendSuccess, sendError } = require("../utils/response");

// @desc    Get employees based on user role
// @route   GET /api/employees/list
// @access  Private (Admin gets all, Employee gets only their own)
exports.getAllEmployees = async (req, res) => {
  try {
    console.log("=== GET ALL EMPLOYEES CALLED ===");

    // FIX: Check both User and Employee collections
    let user = await User.findById(req.user.id);
    let userType = "admin";

    if (!user) {
      user = await Employee.findById(req.user.id);
      userType = "employee";
    }

    if (!user) {
      console.log("User not found:", req.user.id);
      return sendError(res, 404, "User not found");
    }

    console.log("User found:", {
      id: user._id,
      email: user.email,
      role: user.userRole,
      companyEmail: user.companyEmail,
    });

    let employees = [];

    if (user.userRole === "admin") {
      // ADMIN: Get ALL employees for their company
      employees = await Employee.find({
        companyEmail: user.companyEmail,
        isActive: true,
      })
        .select(
          "name email specificRole profileImage shift payType payAmount currency weeklyHours employmentType employmentDuration"
        )
        .sort({ name: 1 })
        .lean();

      console.log(
        `Admin - Found ${employees.length} employees for company: ${user.companyEmail}`
      );
    } else if (user.userRole === "employee") {
      // EMPLOYEE: Get ALL employees from their company (not just their own data)
      employees = await Employee.find({
        _id: user._id,
        isActive: true,
      })
        .select(
          "name email specificRole profileImage shift payType payAmount currency weeklyHours employmentType employmentDuration"
        )
        .sort({ name: 1 })
        .lean();

      console.log(
        `Employee - Found ${employees.length} employees for company: ${user.companyEmail}`
      );
    } else {
      return sendError(res, 403, "Invalid user role");
    }

    return sendSuccess(res, 200, "Employees retrieved successfully", {
      employees,
      count: employees.length,
      userRole: user.userRole,
    });
  } catch (error) {
    console.error("Get employees error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Get total employee count for company
// @route   GET /api/employees/count
// @access  Private (Both Admin and Employee can see total count)
exports.getEmployeesCount = async (req, res) => {
  try {
    console.log("=== GET EMPLOYEES COUNT CALLED ===");

    let user = await User.findById(req.user.id);

    if (!user) {
      user = await Employee.findById(req.user.id);
    }

    if (!user) {
      return sendError(res, 404, "User not found");
    }

    // Get ALL employees count for the company (for both admin and employee)
    const count = await Employee.countDocuments({
      companyEmail: user.companyEmail,
      isActive: true,
    });

    console.log(`Total employees in company: ${count}`);

    return sendSuccess(res, 200, "Employee count retrieved successfully", {
      count,
      userRole: user.userRole,
    });
  } catch (error) {
    console.error("Get employee count error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Get single employee by ID
// @route   GET /api/employees/:id
// @access  Private
exports.getEmployeeById = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return sendError(res, 404, "User not found");
    }

    const employee = await Employee.findById(req.params.id);

    if (!employee) {
      return sendError(res, 404, "Employee not found");
    }

    // EMPLOYEE: Can only view their own data
    if (user.userRole === "employee") {
      // Check if the requested employee ID matches their own email
      if (employee.email !== user.email) {
        return sendError(
          res,
          403,
          "Access denied. You can only view your own data."
        );
      }
    }

    // ADMIN: Can only view employees from their company
    if (user.userRole === "admin") {
      if (employee.companyEmail !== user.companyEmail) {
        return sendError(
          res,
          403,
          "Access denied. Employee not in your company."
        );
      }
    }

    return sendSuccess(res, 200, "Employee retrieved successfully", {
      employee,
    });
  } catch (error) {
    console.error("Get employee error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Delete employee
// @route   DELETE /api/employees/:id
// @access  Private (Admin only)
exports.deleteEmployee = async (req, res) => {
  try {
    console.log("=== DELETE EMPLOYEE CALLED ===");
    console.log("Param received:", req.params.id);

    const user = await User.findById(req.user.id);

    if (!user || user.userRole !== "admin") {
      return sendError(res, 403, "Access denied. Admin only.");
    }

    const identifier = req.params.id;
    console.log("Identifier:", identifier);

    let employee;

    // Check if it's an email or ID
    if (identifier.includes("@")) {
      console.log("Searching by email:", identifier);
      employee = await Employee.findOne({ email: identifier });
    } else {
      console.log("Searching by ID:", identifier);
      employee = await Employee.findById(identifier);
    }

    if (!employee) {
      console.log("Employee not found");
      return sendError(res, 404, "Employee not found");
    }

    console.log("Employee found:", employee.email);

    if (employee.companyEmail !== user.companyEmail) {
      console.log("Company mismatch:", {
        employeeCompany: employee.companyEmail,
        adminCompany: user.companyEmail,
      });
      return sendError(res, 403, "Not authorized to delete this employee.");
    }

    // ✅ FIX: Hard delete using deleteOne()
    await employee.deleteOne();

    console.log("Employee permanently deleted successfully");

    return sendSuccess(res, 200, "Employee deleted successfully");
  } catch (error) {
    console.error("Delete employee error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Update employee
// @route   PUT /api/employees/:id
// @access  Private (Admin only)
exports.updateEmployee = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user || user.userRole !== "admin") {
      return sendError(res, 403, "Access denied. Admin only.");
    }

    const employee = await Employee.findById(req.params.id);

    if (!employee) {
      return sendError(res, 404, "Employee not found");
    }

    // Admin can only update employees from their company
    if (employee.companyEmail !== user.companyEmail) {
      return sendError(res, 403, "Not authorized to update this employee.");
    }

    const allowedUpdates = [
      "name",
      "specificRole",
      "shift",
      "payType",
      "payAmount",
      "currency",
      "weeklyHours",
      "employmentType",
      "employmentDuration",
      "isActive",
      "onboardingNotes",
    ];

    allowedUpdates.forEach((field) => {
      if (req.body[field] !== undefined) {
        employee[field] = req.body[field];
      }
    });

    await employee.save();

    return sendSuccess(res, 200, "Employee updated successfully", {
      employee,
    });
  } catch (error) {
    console.error("Update employee error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Export attendance records as CSV
// @route   GET /api/attendance/export-csv
// @access  Private (Admin gets all, Employee gets only their own)
exports.exportAttendanceCSV = async (req, res) => {
  try {
    let user = await User.findById(req.user.id);
    let userType = "admin";

    if (!user) {
      user = await Employee.findById(req.user.id);
      userType = "employee";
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

      dateQuery = {
        $gte: start,
        $lte: end,
      };
    }

    let query = { companyEmail: user.companyEmail };

    if (startDate && endDate) {
      query.date = dateQuery;
    }

    if (status && status !== "All") {
      query.status = status;
    }

    // If employee, only get their own data
    if (user.userRole === "employee") {
      query.employeeId = user._id;
    }

    const Attendance = require("../models/Attendance");
    const attendanceRecords = await Attendance.find(query)
      .populate("employeeId", "name email specificRole")
      .sort({ date: -1 });

    const csvHeaders = [
      "Employee Name",
      "Email",
      "Department",
      "Date",
      "Check In",
      "Check Out",
      "Work Duration",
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
          `"${record.employeeId?.name || "Unknown"}"`,
          `"${record.employeeId?.email || "N/A"}"`,
          `"${record.employeeId?.specificRole || "Unassigned"}"`,
          `"${new Date(record.date).toLocaleDateString("en-US")}"`,
          `"${formatDateTime(record.checkIn)}"`,
          `"${formatDateTime(record.checkOut)}"`,
          `"${record.workDuration || "N/A"}"`,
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
