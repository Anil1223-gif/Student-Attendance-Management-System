const Shift = require("../models/Shift");
const ShiftRequest = require("../models/ShiftRequest");
const Employee = require("../models/Employee");
const User = require("../models/User");
const { createNotification } = require("./notificationController");
const { sendSuccess, sendError } = require("../utils/response");

// ============================================
// ADMIN SHIFT ASSIGNMENT
// ============================================

// @desc    Assign shift to multiple employees
// @route   POST /api/shift/assign
// @access  Private (Admin only)
exports.assignShift = async (req, res) => {
  try {
    const admin = await User.findById(req.user.id);

    if (!admin || admin.userRole !== "admin") {
      return sendError(res, 403, "Access denied. Admin only.");
    }

    const { selectedEmployees, shift, customShift, dateRange, closedDays } =
      req.body;

    if (!selectedEmployees || selectedEmployees.length === 0) {
      return sendError(res, 400, "Please select at least one employee");
    }

    if (!shift || !dateRange || dateRange.length !== 2) {
      return sendError(res, 400, "Please provide shift and date range");
    }

    const assignments = [];
    const errors = [];

    for (const employeeEmail of selectedEmployees) {
      try {
        const employee = await Employee.findOne({
          email: employeeEmail,
          companyEmail: admin.companyEmail,
          isActive: true,
        });

        if (!employee) {
          errors.push({
            employeeEmail,
            error: "Employee not found or not active",
          });
          continue;
        }

        // Create shift assignment
        // Create shift assignment
        const shiftAssignment = await Shift.create({
          employeeEmail: employee.email,
          employeeName: employee.name,
          shift: shift,
          customShift: customShift || "",
          startDate: new Date(dateRange[0]),
          endDate: new Date(dateRange[1]),
          closedDays: closedDays || [],
          assignedBy: admin.email,
          assignedDate: new Date(),
          companyEmail: admin.companyEmail,
          isActive: true,
        });

        // ✅ UPDATE EMPLOYEE'S BASE SHIFT IN DATABASE
        employee.shift = shift;
        if (customShift) {
          employee.customShift = customShift;
        }
        await employee.save();
        // ✅ ADD THESE LINES HERE - SEND NOTIFICATION
        await createNotification({
          recipientEmail: employee.email,
          type: "shift_assignment",
          title: "🔔 New Shift Assignment",
          message: `Admin has assigned you ${shift} shift from ${new Date(
            dateRange[0]
          ).toLocaleDateString()} to ${new Date(
            dateRange[1]
          ).toLocaleDateString()}. ${
            customShift ? `Custom shift: ${customShift}` : ""
          }`,
          shiftId: shiftAssignment._id,
        });

        if (employee.emailNotifications) {
          const {
            sendEmailNotification,
          } = require("../utils/notificationHelper");
          await sendEmailNotification(
            employee.email,
            "🔔 New Shift Assignment",
            `You have been assigned a new shift.<br><br>
    <strong>Shift:</strong> ${shift}<br>
    ${customShift ? `<strong>Custom Shift:</strong> ${customShift}<br>` : ""}
    <strong>Start Date:</strong> ${new Date(
      dateRange[0]
    ).toLocaleDateString()}<br>
    <strong>End Date:</strong> ${new Date(
      dateRange[1]
    ).toLocaleDateString()}<br>
    ${
      closedDays && closedDays.length > 0
        ? `<strong>Closed Days:</strong> ${closedDays.join(", ")}<br>`
        : ""
    }
    <br>Please check your dashboard for details.`
          );
        }

        assignments.push(shiftAssignment);
      } catch (error) {
        errors.push({
          employeeEmail,
          error: error.message,
        });
      }
    }

    return sendSuccess(res, 201, "Shift assignments created", {
      created: assignments.length,
      failed: errors.length,
      assignments,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error("Assign shift error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

exports.getAllAssignments = async (req, res) => {
  try {
    // ✅ FIXED: Allow both admin and employee to access
    let user = await User.findById(req.user.id);
    let userType = "admin";

    if (!user) {
      user = await Employee.findById(req.user.id);
      userType = "employee";
    }

    if (!user) {
      return sendError(res, 404, "User not found");
    }

    const { startDate, endDate, employeeEmail } = req.query;

    let query = {
      companyEmail: user.companyEmail,
      isActive: true,
    };

    if (startDate && endDate) {
      query.$or = [
        {
          startDate: { $lte: new Date(endDate) },
          endDate: { $gte: new Date(startDate) },
        },
      ];
    }

    if (employeeEmail) {
      query.employeeEmail = employeeEmail;
    }

    const assignments = await Shift.find(query).sort({ startDate: -1 }).lean();

    return sendSuccess(res, 200, "Shift assignments retrieved", {
      assignments,
      count: assignments.length,
    });
  } catch (error) {
    console.error("Get assignments error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

exports.updateAssignment = async (req, res) => {
  try {
    const admin = await User.findById(req.user.id);

    if (!admin || admin.userRole !== "admin") {
      return sendError(res, 403, "Access denied. Admin only.");
    }

    const assignment = await Shift.findById(req.params.id);

    if (!assignment) {
      return sendError(res, 404, "Shift assignment not found");
    }

    if (assignment.companyEmail !== admin.companyEmail) {
      return sendError(res, 403, "Not authorized to update this assignment");
    }

    const { shift, customShift, startDate, endDate, closedDays, isActive } =
      req.body;

    if (shift) assignment.shift = shift;
    if (customShift !== undefined) assignment.customShift = customShift;
    if (startDate) assignment.startDate = new Date(startDate);
    if (endDate) assignment.endDate = new Date(endDate);
    if (closedDays !== undefined) assignment.closedDays = closedDays;
    if (isActive !== undefined) assignment.isActive = isActive;

    await assignment.save();

    return sendSuccess(res, 200, "Shift assignment updated", {
      assignment,
    });
  } catch (error) {
    console.error("Update assignment error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Delete shift assignment
// @route   DELETE /api/shift/assignment/:id
// @access  Private (Admin only)
exports.deleteAssignment = async (req, res) => {
  try {
    const admin = await User.findById(req.user.id);

    if (!admin || admin.userRole !== "admin") {
      return sendError(res, 403, "Access denied. Admin only.");
    }

    const assignment = await Shift.findById(req.params.id);

    if (!assignment) {
      return sendError(res, 404, "Shift assignment not found");
    }

    if (assignment.companyEmail !== admin.companyEmail) {
      return sendError(res, 403, "Not authorized to delete this assignment");
    }

    await assignment.deleteOne();

    return sendSuccess(res, 200, "Shift assignment deleted");
  } catch (error) {
    console.error("Delete assignment error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// ============================================
// EMPLOYEE SHIFT REQUESTS
// ============================================

// @desc    Create shift change request (Employee)
// @route   POST /api/shift/request
// @access  Private (Employee only)
exports.createShiftRequest = async (req, res) => {
  try {
    const employee = await Employee.findById(req.user.id);

    if (!employee || employee.userRole !== "employee") {
      return sendError(res, 403, "Only employees can create shift requests");
    }

    const {
      requestedShift,
      requestedEmploymentType,
      dateRange,
      closedDays,
      reason,
    } = req.body;

    if (!requestedShift || !requestedEmploymentType || !dateRange || !reason) {
      return sendError(res, 400, "Please provide all required fields");
    }

    const shiftRequest = await ShiftRequest.create({
      employeeEmail: employee.email,
      employeeName: employee.name,
      profileImage: employee.profileImage || "",
      currentDepartment: employee.specificRole,
      currentShift: employee.shift,
      currentEmploymentType: employee.employmentType,
      requestedShift,
      requestedEmploymentType,
      dateRange,
      closedDays: closedDays || [],
      reason,
      requestDate: new Date(),
      status: "pending",
      companyEmail: employee.companyEmail,
    });

    // ✅ SEND NOTIFICATION TO ADMIN
    const adminUser = await User.findOne({
      userRole: "admin",
      companyEmail: employee.companyEmail, // ✅ Same company
    });

    if (adminUser) {
      await createNotification({
        recipientEmail: adminUser.email,
        type: "shift_approval",
        title: "🔔 New Shift Change Request",
        message: `${employee.name} has requested a shift change from ${
          employee.shift
        } to ${requestedShift} (${new Date(
          dateRange[0]
        ).toLocaleDateString()} - ${new Date(
          dateRange[1]
        ).toLocaleDateString()}).`,
        read: false,
        shiftRequestId: shiftRequest._id,
      });
    }

    return sendSuccess(res, 201, "Shift request created successfully", {
      request: shiftRequest,
    });
  } catch (error) {
    console.error("Create shift request error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Get shift requests (Admin sees all, Employee sees own)
// @route   GET /api/shift/requests
// @access  Private
exports.getShiftRequests = async (req, res) => {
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

    const { status } = req.query;

    let query = { companyEmail: user.companyEmail };

    if (status && status !== "all") {
      query.status = status;
    }

    // Employee only sees their own requests
    if (userType === "employee") {
      query.employeeEmail = user.email;

      // Clean up expired approved/rejected requests
      const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
      await ShiftRequest.deleteMany({
        employeeEmail: user.email,
        status: { $in: ["approved", "rejected"] },
        decisionTime: { $lt: oneDayAgo },
      });
    }

    const requests = await ShiftRequest.find(query)
      .sort({ requestDate: -1 })
      .lean();

    return sendSuccess(res, 200, "Shift requests retrieved", {
      requests,
      count: requests.length,
      userRole: user.userRole,
    });
  } catch (error) {
    console.error("Get shift requests error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Approve/Reject shift request
// @route   PUT /api/shift/request/:id/review
// @access  Private (Admin only)
exports.reviewShiftRequest = async (req, res) => {
  try {
    const admin = await User.findById(req.user.id);

    if (!admin || admin.userRole !== "admin") {
      return sendError(res, 403, "Access denied. Admin only.");
    }

    const { status, adminNotes } = req.body;

    if (!status || !["approved", "rejected"].includes(status)) {
      return sendError(res, 400, "Invalid status");
    }

    const request = await ShiftRequest.findById(req.params.id);

    if (!request) {
      return sendError(res, 404, "Shift request not found");
    }

    if (request.companyEmail !== admin.companyEmail) {
      return sendError(res, 403, "Not authorized to review this request");
    }

    // ✅ Allow re-review or just return current status
    if (request.status !== "pending") {
      return sendSuccess(res, 200, `Request is already ${request.status}`, {
        request,
      });
    }

    request.status = status;
    request.decisionTime = Date.now();
    request.reviewedBy = admin.email;
    request.reviewedAt = new Date();
    request.adminNotes = adminNotes || "";

    await request.save();

    // If approved, create shift assignment
    // If approved, create shift assignment
    // if (status === "approved") {
    //   const employee = await Employee.findOne({
    //     email: request.employeeEmail,
    //     companyEmail: admin.companyEmail,
    //   });

    //   if (employee) {
    //     await Shift.create({
    //       employeeEmail: employee.email,
    //       employeeName: employee.name,
    //       shift: request.requestedShift,
    //       startDate: new Date(request.dateRange[0]),
    //       endDate: new Date(request.dateRange[1]),
    //       closedDays: request.closedDays || [],
    //       assignedBy: admin.email,
    //       assignedDate: new Date(),
    //       companyEmail: admin.companyEmail,
    //       isActive: true,
    //     });

    //     // ✅ UPDATE EMPLOYEE'S BASE SHIFT AND EMPLOYMENT TYPE IN DATABASE
    //     employee.shift = request.requestedShift;
    //     if (request.requestedEmploymentType !== employee.employmentType) {
    //       employee.employmentType = request.requestedEmploymentType;
    //     }
    //     await employee.save();
    //   }
    // }

    if (status === "approved") {
      const employee = await Employee.findOne({
        email: request.employeeEmail,
        companyEmail: admin.companyEmail,
      });

      if (employee) {
        await Shift.create({
          employeeEmail: employee.email,
          employeeName: employee.name,
          shift: request.requestedShift,
          startDate: new Date(request.dateRange[0]),
          endDate: new Date(request.dateRange[1]),
          closedDays: request.closedDays || [],
          assignedBy: admin.email,
          assignedDate: new Date(),
          companyEmail: admin.companyEmail,
          isActive: true,
        });

        employee.shift = request.requestedShift;
        if (request.requestedEmploymentType !== employee.employmentType) {
          employee.employmentType = request.requestedEmploymentType;
        }
        await employee.save();

        // ✅ ADD THIS: Send notification
        await createNotification({
          recipientEmail: employee.email,
          type: "shift_change",
          title: "✅ Shift Change Approved",
          message: `Admin has assigned you ${shift} shift from ${new Date(
            dateRange[0]
          ).toLocaleDateString()} to ${new Date(
            dateRange[1]
          ).toLocaleDateString()}. ${
            customShift ? `Custom shift: ${customShift}` : ""
          }`,
          shiftId: request._id,
        });
      }
    }

    // Also add notification for rejection
    if (status === "rejected") {
      await createNotification({
        recipientEmail: request.employeeEmail,
        type: "shift_change",
        title: "❌ Shift Change Rejected",
        message: `Your shift change request has been rejected. ${
          adminNotes || ""
        }`,
        shiftId: request._id,
      });
    }
    return sendSuccess(res, 200, `Shift request ${status}`, {
      request,
    });
  } catch (error) {
    console.error("Review shift request error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// ============================================
// EMPLOYEE SCHEDULE QUERIES
// ============================================

// @desc    Get employee's current shift for a specific date
// @route   GET /api/shift/employee/current
// @access  Private (Employee)
exports.getEmployeeCurrentShift = async (req, res) => {
  try {
    const employee = await Employee.findById(req.user.id);

    if (!employee || employee.userRole !== "employee") {
      return sendError(res, 403, "Only employees can access this");
    }

    const { date } = req.query;
    const checkDate = date ? new Date(date) : new Date();
    checkDate.setHours(0, 0, 0, 0);

    const assignment = await Shift.findOne({
      employeeEmail: employee.email,
      startDate: { $lte: checkDate },
      endDate: { $gte: checkDate },
      isActive: true,
    }).sort({ createdAt: -1 });

    const result = {
      date: checkDate,
      shift: assignment ? assignment.shift : employee.shift,
      customShift: assignment ? assignment.customShift : "",
      closedDays: assignment ? assignment.closedDays : [],
      assignmentId: assignment ? assignment._id : null,
    };

    return sendSuccess(res, 200, "Current shift retrieved", result);
  } catch (error) {
    console.error("Get current shift error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Get employee's weekly schedule
// @route   GET /api/shift/employee/weekly
// @access  Private (Employee)
exports.getEmployeeWeeklySchedule = async (req, res) => {
  try {
    const employee = await Employee.findById(req.user.id);

    if (!employee || employee.userRole !== "employee") {
      return sendError(res, 403, "Only employees can access this");
    }

    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return sendError(res, 400, "Please provide start and end dates");
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    const assignments = await Shift.find({
      employeeEmail: employee.email,
      $or: [{ startDate: { $lte: end }, endDate: { $gte: start } }],
      isActive: true,
    }).sort({ startDate: 1 });

    const schedule = {};
    const days = [
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
      "Sunday",
    ];

    let currentDate = new Date(start);
    while (currentDate <= end) {
      const dayName =
        days[currentDate.getDay() === 0 ? 6 : currentDate.getDay() - 1];

      const activeAssignment = assignments.find((a) =>
        a.isActiveOnDate(currentDate)
      );

      if (activeAssignment && activeAssignment.isDayClosed(dayName)) {
        schedule[dayName] = "closed";
      } else if (activeAssignment) {
        schedule[dayName] = activeAssignment.shift;
      } else {
        schedule[dayName] = employee.shift;
      }

      currentDate.setDate(currentDate.getDate() + 1);
    }

    return sendSuccess(res, 200, "Weekly schedule retrieved", {
      schedule,
      employee: {
        name: employee.name,
        email: employee.email,
        department: employee.specificRole,
      },
    });
  } catch (error) {
    console.error("Get weekly schedule error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};
// @desc    Get all unique departments from company employees
// @route   GET /api/shift/departments
// @access  Private (Admin only)
// exports.getDepartments = async (req, res) => {
//   try {
//     const admin = await User.findById(req.user.id);

//     if (!admin || admin.userRole !== "admin") {
//       return sendError(res, 403, "Access denied. Admin only.");
//     }

//     // Get all active employees from the same company
//     const employees = await Employee.find({
//       companyEmail: admin.companyEmail,
//       isActive: true,
//     }).select("specificRole");

//     // Extract unique departments
//     const departments = [
//       ...new Set(employees.map((emp) => emp.specificRole).filter(Boolean)),
//     ];

//     return sendSuccess(res, 200, "Departments retrieved", {
//       departments: departments.sort(),
//       count: departments.length,
//     });
//   } catch (error) {
//     console.error("Get departments error:", error);
//     return sendError(res, 500, "Server error", error.message);
//   }
// };

// @desc    Get all unique departments from company employees
// @route   GET /api/shift/departments
// @access  Private (Admin only)
exports.getDepartments = async (req, res) => {
  try {
    const admin = await User.findById(req.user.id);

    if (!admin || admin.userRole !== "admin") {
      return sendError(res, 403, "Access denied. Admin only.");
    }

    // Get all active employees from the same company
    const employees = await Employee.find({
      companyEmail: admin.companyEmail,
      isActive: true,
    }).select("specificRole");

    // Extract unique departments
    const departments = [
      ...new Set(employees.map((emp) => emp.specificRole).filter(Boolean)),
    ];

    return sendSuccess(res, 200, "Departments retrieved", {
      departments: departments.sort(),
      count: departments.length,
    });
  } catch (error) {
    console.error("Get departments error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};
// @desc    Approve/Reject shift request
// @route   PUT /api/shift/request/:id/review
// @access  Private (Admin only)
exports.reviewShiftRequest = async (req, res) => {
  try {
    const admin = await User.findById(req.user.id);

    if (!admin || admin.userRole !== "admin") {
      return sendError(res, 403, "Access denied. Admin only.");
    }

    const { status, adminNotes } = req.body;

    if (!status || !["approved", "rejected"].includes(status)) {
      return sendError(res, 400, "Invalid status");
    }

    const request = await ShiftRequest.findById(req.params.id);

    if (!request) {
      return sendError(res, 404, "Shift request not found");
    }

    if (request.companyEmail !== admin.companyEmail) {
      return sendError(res, 403, "Not authorized to review this request");
    }

    if (request.status !== "pending") {
      return sendSuccess(res, 200, `Request is already ${request.status}`, {
        request,
      });
    }

    request.status = status;
    request.decisionTime = Date.now();
    request.reviewedBy = admin.email;
    request.reviewedAt = new Date();
    request.adminNotes = adminNotes || "";

    await request.save();

    if (status === "approved") {
      const employee = await Employee.findOne({
        email: request.employeeEmail,
        companyEmail: admin.companyEmail,
      });

      if (employee) {
        // Create shift assignment
        const shiftAssignment = await Shift.create({
          employeeEmail: employee.email,
          employeeName: employee.name,
          shift: request.requestedShift,
          customShift: request.customShift || "",
          startDate: new Date(request.dateRange[0]),
          endDate: new Date(request.dateRange[1]),
          closedDays: request.closedDays || [],
          assignedBy: admin.email,
          assignedDate: new Date(),
          companyEmail: admin.companyEmail,
          isActive: true,
        });

        // Update employee base shift and employment type
        employee.shift = request.requestedShift;
        if (request.requestedEmploymentType !== employee.employmentType) {
          employee.employmentType = request.requestedEmploymentType;
        }
        await employee.save();

        // ✅ FIXED: Send notification with correct variables
        await createNotification({
          recipientEmail: employee.email,
          type: "shift_change",
          title: "✅ Shift Change Approved",
          message: `Your shift change request has been approved. You are now assigned ${
            request.requestedShift
          } shift from ${new Date(
            request.dateRange[0]
          ).toLocaleDateString()} to ${new Date(
            request.dateRange[1]
          ).toLocaleDateString()}. ${
            adminNotes ? `Admin note: ${adminNotes}` : ""
          }`,
          shiftId: shiftAssignment._id,
        });

        // Send email notification if enabled
        if (employee.emailNotifications) {
          const {
            sendEmailNotification,
          } = require("../utils/notificationHelper");
          await sendEmailNotification(
            employee.email,
            "✅ Shift Change Approved",
            `Your shift change request has been approved.<br><br>
            <strong>New Shift:</strong> ${request.requestedShift}<br>
            <strong>Start Date:</strong> ${new Date(
              request.dateRange[0]
            ).toLocaleDateString()}<br>
            <strong>End Date:</strong> ${new Date(
              request.dateRange[1]
            ).toLocaleDateString()}<br>
            ${
              request.closedDays && request.closedDays.length > 0
                ? `<strong>Closed Days:</strong> ${request.closedDays.join(
                    ", "
                  )}<br>`
                : ""
            }
            ${
              adminNotes ? `<strong>Admin Note:</strong> ${adminNotes}<br>` : ""
            }
            <br>Please check your dashboard for details.`
          );
        }
      }
    }

    // Send notification for rejection
    if (status === "rejected") {
      await createNotification({
        recipientEmail: request.employeeEmail,
        type: "shift_change",
        title: "❌ Shift Change Rejected",
        message: `Your shift change request to ${
          request.requestedShift
        } has been rejected. ${adminNotes ? `Reason: ${adminNotes}` : ""}`,
        shiftId: request._id,
      });

      // Send email notification for rejection if enabled
      const employee = await Employee.findOne({
        email: request.employeeEmail,
        companyEmail: admin.companyEmail,
      });

      if (employee && employee.emailNotifications) {
        const {
          sendEmailNotification,
        } = require("../utils/notificationHelper");
        await sendEmailNotification(
          employee.email,
          "❌ Shift Change Rejected",
          `Your shift change request has been rejected.<br><br>
          <strong>Requested Shift:</strong> ${request.requestedShift}<br>
          ${adminNotes ? `<strong>Reason:</strong> ${adminNotes}<br>` : ""}
          <br>You can submit a new request if needed.`
        );
      }
    }

    return sendSuccess(res, 200, `Shift request ${status}`, {
      request,
    });
  } catch (error) {
    console.error("Review shift request error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};
