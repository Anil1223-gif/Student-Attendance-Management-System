const Attendance = require("../models/Attendance");
const Employee = require("../models/Employee");
const User = require("../models/User");
const { sendSuccess, sendError } = require("../utils/response");
const PDFDocument = require("pdfkit");
const Teacher = require("../models/Teacher");
const Student = require("../models/Student");

// PDF Generation Function
function generatePDF(data, headers, reportType, res, fileName) {
  const doc = new PDFDocument({ margin: 50 });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${fileName}.pdf"`
  );

  doc.pipe(res);

  // Title
  doc.fontSize(20).text(reportType.toUpperCase(), { align: "center" });
  doc.moveDown();
  doc
    .fontSize(10)
    .text(`Generated: ${new Date().toLocaleString()}`, { align: "center" });
  doc.text(`Total Records: ${data.length}`, { align: "center" });
  doc.moveDown(2);

  // Table
  const tableTop = 150;
  const cellWidth = 80;
  let yPosition = tableTop;

  // Headers
  doc.fontSize(9).fillColor("#000");
  headers.forEach((header, i) => {
    doc.text(header, 50 + i * cellWidth, yPosition, {
      width: cellWidth,
      align: "left",
    });
  });

  yPosition += 20;
  doc
    .strokeColor("#cccccc")
    .moveTo(50, yPosition)
    .lineTo(550, yPosition)
    .stroke();
  yPosition += 10;

  // Data rows
  data.forEach((item) => {
    if (yPosition > 700) {
      doc.addPage();
      yPosition = 50;
    }

    headers.forEach((header, i) => {
      const key = header.toLowerCase().replace(/[^a-z0-9]/g, "");
      const value = String(item[key] || "N/A");
      doc.fontSize(8).text(value, 50 + i * cellWidth, yPosition, {
        width: cellWidth - 5,
        align: "left",
        ellipsis: true,
      });
    });

    yPosition += 25;
  });

  doc.end();
}

const getAttendanceReport = async (req, res) => {
  try {
    // ✅ Check all three models
    let user = await User.findById(req.user.id);
    let userType = "admin";

    if (!user) {
      user = await Teacher.findById(req.user.id);
      userType = "teacher";
    }

    if (!user) {
      user = await Student.findById(req.user.id);
      userType = "student";
    }

    if (!user) return sendError(res, 404, "User not found");

    const { startDate, endDate, employeeEmail, department } = req.query;

    // Get all users that should be shown
    let usersToShow = [];

    // STUDENT/TEACHER: Can only see their OWN attendance
    if (userType !== "admin") {
      usersToShow = [user];
    }
    // ADMIN: Filter by specific user
    else if (employeeEmail && employeeEmail !== "all") {
      // Check in all three models
      let targetUser = await User.findOne({
        email: employeeEmail,
        schoolEmail: user.schoolEmail,
      });

      if (!targetUser) {
        targetUser = await Teacher.findOne({
          email: employeeEmail,
          schoolEmail: user.schoolEmail,
        });
      }

      if (!targetUser) {
        targetUser = await Student.findOne({
          email: employeeEmail,
          schoolEmail: user.schoolEmail,
        });
      }

      if (targetUser) usersToShow = [targetUser];
    }
    // ADMIN: Filter by department/role
    else if (department) {
      const teachers = await Teacher.find({
        schoolEmail: user.schoolEmail,
        department: department,
        isActive: true,
      });
      const students = await Student.find({
        schoolEmail: user.schoolEmail,
        class: department,
        isActive: true,
      });
      usersToShow = [...teachers, ...students];
    }
    // ADMIN: Show all users (teachers and students)
    else {
      const teachers = await Teacher.find({
        schoolEmail: user.schoolEmail,
        isActive: true,
      });
      const students = await Student.find({
        schoolEmail: user.schoolEmail,
        isActive: true,
      });
      usersToShow = [...teachers, ...students];
    }

    // Build attendance query
    let query = { schoolEmail: user.schoolEmail };

    if (startDate && endDate) {
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      query.date = { $gte: start, $lte: end };
    }

    // Filter by the users we want to show
    query.userId = { $in: usersToShow.map((e) => e._id) };

    // ✅ Use userId instead of employeeId and populate correctly
    const attendanceRecords = await Attendance.find(query)
      .populate(
        "userId",
        "name email userRole class section department education"
      )
      .sort({ date: -1 })
      .lean();

    // For date range queries, show absent records for users with no attendance
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      const allRecords = [];
      const userRecordMap = {};

      // Group existing records by user and date
      attendanceRecords.forEach((record) => {
        const userId = record.userId?._id?.toString();
        const dateKey = new Date(record.date).toDateString();
        const key = `${userId}_${dateKey}`;

        // ✅ Map the fields correctly
        userRecordMap[key] = {
          _id: record._id,
          employeeId: {
            _id: record.userId._id,
            name: record.userId.name,
            email: record.userId.email,
            specificRole:
              record.userId.department ||
              record.userId.class ||
              record.userId.userRole,
            profileImage: record.userId.profileImage,
          },
          date: record.date,
          checkIn: record.markedAt, // ✅ Use markedAt instead of checkIn
          checkOut: null, // Your system doesn't have checkout
          workingTime: "N/A",
          workingHours: 0,
          status: record.status,
        };
        allRecords.push(userRecordMap[key]);
      });

      // Add absent records for users with no attendance on specific dates
      for (const usr of usersToShow) {
        let currentDate = new Date(start);
        while (currentDate <= end) {
          const dateKey = new Date(currentDate).toDateString();
          const key = `${usr._id.toString()}_${dateKey}`;

          if (!userRecordMap[key]) {
            allRecords.push({
              _id: `absent_${usr._id}_${currentDate.toISOString()}`,
              employeeId: {
                _id: usr._id,
                name: usr.name,
                email: usr.email,
                specificRole: usr.department || usr.class || usr.userRole,
                profileImage: usr.profileImage,
              },
              date: new Date(currentDate),
              checkIn: null,
              checkOut: null,
              workingTime: "N/A",
              workingHours: 0,
              status: "Absent",
            });
          }
          currentDate.setDate(currentDate.getDate() + 1);
        }
      }

      return sendSuccess(res, 200, "Attendance report retrieved", {
        records: allRecords.sort((a, b) => new Date(b.date) - new Date(a.date)),
        count: allRecords.length,
      });
    }

    // If NO date range, show all existing records + users with 0 attendance
    const usersWithRecords = new Set(
      attendanceRecords.map((r) => r.userId?._id?.toString())
    );

    const usersWithoutRecords = usersToShow
      .filter((usr) => !usersWithRecords.has(usr._id.toString()))
      .map((usr) => ({
        _id: `no-record_${usr._id}`,
        employeeId: {
          _id: usr._id,
          name: usr.name,
          email: usr.email,
          specificRole: usr.department || usr.class || usr.userRole,
          profileImage: usr.profileImage,
        },
        date: new Date(),
        checkIn: null,
        checkOut: null,
        workingTime: "N/A",
        workingHours: 0,
        status: "Absent",
      }));

    // ✅ Map existing records correctly
    const mappedRecords = attendanceRecords.map((record) => ({
      _id: record._id,
      employeeId: {
        _id: record.userId._id,
        name: record.userId.name,
        email: record.userId.email,
        specificRole:
          record.userId.department ||
          record.userId.class ||
          record.userId.userRole,
        profileImage: record.userId.profileImage,
      },
      date: record.date,
      checkIn: record.markedAt, // ✅ Use markedAt
      checkOut: null,
      workingTime: "N/A",
      workingHours: 0,
      status: record.status,
    }));

    const allRecords = [...mappedRecords, ...usersWithoutRecords];

    return sendSuccess(res, 200, "Attendance report retrieved", {
      records: allRecords,
      count: allRecords.length,
    });
  } catch (error) {
    console.error("Get attendance report error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

const getProductivityReport = async (req, res) => {
  try {
    // ✅ Check all three models
    let user = await User.findById(req.user.id);
    let userType = "admin";

    if (!user) {
      user = await Teacher.findById(req.user.id);
      userType = "teacher";
    }

    if (!user) {
      user = await Student.findById(req.user.id);
      userType = "student";
    }

    if (!user) return sendError(res, 404, "User not found");

    const { startDate, endDate, employeeEmail, department } = req.query;
    let query = { schoolEmail: user.schoolEmail };

    if (startDate && endDate) {
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      query.date = { $gte: start, $lte: end };
    }

    let usersToShow = [];

    // STUDENT/TEACHER: Can only see their OWN productivity
    if (userType !== "admin") {
      usersToShow = [user];
      query.userId = user._id; // ✅ Use userId
    }
    // ADMIN: Filter by specific user
    else if (employeeEmail && employeeEmail !== "all") {
      let targetUser = await User.findOne({
        email: employeeEmail,
        schoolEmail: user.schoolEmail,
      });

      if (!targetUser) {
        targetUser = await Teacher.findOne({
          email: employeeEmail,
          schoolEmail: user.schoolEmail,
        });
      }

      if (!targetUser) {
        targetUser = await Student.findOne({
          email: employeeEmail,
          schoolEmail: user.schoolEmail,
        });
      }

      if (targetUser) {
        usersToShow = [targetUser];
        query.userId = targetUser._id;
      }
    }
    // ADMIN: Filter by department
    else if (department) {
      const teachers = await Teacher.find({
        schoolEmail: user.schoolEmail,
        department: department,
        isActive: true,
      });
      const students = await Student.find({
        schoolEmail: user.schoolEmail,
        class: department,
        isActive: true,
      });
      usersToShow = [...teachers, ...students];
      query.userId = { $in: usersToShow.map((e) => e._id) };
    }
    // ADMIN: Show all users
    else {
      const teachers = await Teacher.find({
        schoolEmail: user.schoolEmail,
        isActive: true,
      });
      const students = await Student.find({
        schoolEmail: user.schoolEmail,
        isActive: true,
      });
      usersToShow = [...teachers, ...students];
      query.userId = { $in: usersToShow.map((e) => e._id) };
    }

    // ✅ Use userId instead of employeeId
    const attendanceRecords = await Attendance.find(query).populate(
      "userId",
      "name email userRole class section department education"
    );

    const grouped = {};
    attendanceRecords.forEach((record) => {
      const userId = record.userId?._id.toString();
      if (!userId) return;
      if (!grouped[userId]) {
        grouped[userId] = {
          name: record.userId.name,
          email: record.userId.email,
          role:
            record.userId.department ||
            record.userId.class ||
            record.userId.userRole,
          totalDays: 0,
          presentDays: 0,
          absentDays: 0,
          totalHours: 0,
        };
      }
      grouped[userId].totalDays++;
      if (record.status === "Present") {
        grouped[userId].presentDays++;
        // Since you don't have working hours, we'll count days
      } else {
        grouped[userId].absentDays++;
      }
    });

    // Add users who have no attendance records
    usersToShow.forEach((usr) => {
      const userId = usr._id.toString();
      if (!grouped[userId]) {
        grouped[userId] = {
          name: usr.name,
          email: usr.email,
          role: usr.department || usr.class || usr.userRole,
          totalDays: 0,
          presentDays: 0,
          absentDays: 0,
          totalHours: 0,
        };
      }
    });

    const productivityData = Object.values(grouped).map((item) => {
      const attendanceRate =
        item.totalDays > 0
          ? Math.round((item.presentDays / item.totalDays) * 100)
          : 0;

      return {
        name: item.name,
        email: item.email,
        role: item.role,
        totalDays: item.totalDays,
        presentDays: item.presentDays,
        absentDays: item.absentDays,
        attendanceRate,
        avgHoursPerDay: "N/A", // Your system doesn't track hours
        totalHours: 0,
      };
    });

    return sendSuccess(res, 200, "Productivity report retrieved", {
      records: productivityData,
      count: productivityData.length,
    });
  } catch (error) {
    console.error("Get productivity report error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

const exportReport = async (req, res) => {
  try {
    // ✅ Check all three models
    let user = await User.findById(req.user.id);
    let userType = "admin";

    if (!user) {
      user = await Teacher.findById(req.user.id);
      userType = "teacher";
    }

    if (!user) {
      user = await Student.findById(req.user.id);
      userType = "student";
    }

    if (!user) return sendError(res, 404, "User not found");

    const {
      reportType,
      format,
      startDate,
      endDate,
      employeeEmail,
      department,
    } = req.query;

    if (!reportType || !format) {
      return sendError(res, 400, "Report type and format are required");
    }

    let data = [];
    let headers = [];
    let fileName = "";

    switch (reportType) {
      case "Attendance Report":
        const attResult = await generateAttendanceData(
          user,
          userType,
          startDate,
          endDate,
          employeeEmail,
          department
        );
        data = attResult.data;
        headers = ["Name", "Email", "Role", "Date", "Marked At", "Status"];
        fileName = `Attendance_Report_${Date.now()}`;
        break;

      case "Productivity Report":
        const prodResult = await generateProductivityData(
          user,
          userType,
          startDate,
          endDate,
          employeeEmail,
          department
        );
        data = prodResult.data;
        headers = [
          "Name",
          "Email",
          "Role",
          "Total Days",
          "Present",
          "Absent",
          "Attendance Rate",
        ];
        fileName = `Productivity_Report_${Date.now()}`;
        break;

      default:
        return sendError(res, 400, "Invalid report type");
    }

    if (data.length === 0) {
      return sendError(res, 404, "No data available for selected criteria");
    }

    if (format === "csv") {
      const csvContent = generateCSV(data, headers);
      res.setHeader("Content-Type", "text/csv;charset=utf-8");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${fileName}.csv"`
      );
      return res.status(200).send(csvContent);
    } else if (format === "pdf") {
      return generatePDF(data, headers, reportType, res, fileName);
    }
    return sendError(res, 400, "Invalid format");
  } catch (error) {
    console.error("Export report error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

async function generateAttendanceData(
  user,
  userType,
  startDate,
  endDate,
  employeeEmail,
  department
) {
  let query = { schoolEmail: user.schoolEmail }; // ✅ Changed from companyEmail

  if (startDate && endDate) {
    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);
    query.date = { $gte: start, $lte: end };
  }

  // STUDENT/TEACHER: Only their own data
  if (userType !== "admin") {
    query.userId = user._id; // ✅ Changed from employeeId
  }
  // ADMIN: Filter by user
  else if (employeeEmail && employeeEmail !== "all") {
    // ✅ Check all three models
    let targetUser = await User.findOne({
      email: employeeEmail,
      schoolEmail: user.schoolEmail,
    });

    if (!targetUser) {
      targetUser = await Teacher.findOne({
        email: employeeEmail,
        schoolEmail: user.schoolEmail,
      });
    }

    if (!targetUser) {
      targetUser = await Student.findOne({
        email: employeeEmail,
        schoolEmail: user.schoolEmail,
      });
    }

    if (targetUser) query.userId = targetUser._id;
  }
  // ADMIN: Filter by department
  else if (department) {
    const teachers = await Teacher.find({
      schoolEmail: user.schoolEmail,
      department: department,
      isActive: true,
    });
    const students = await Student.find({
      schoolEmail: user.schoolEmail,
      class: department,
      isActive: true,
    });
    const allUsers = [...teachers, ...students];
    query.userId = { $in: allUsers.map((e) => e._id) };
  }

  // ✅ Use userId instead of employeeId
  const records = await Attendance.find(query)
    .populate(
      "userId",
      "name email userRole class section department education"
    )
    .lean();

  return {
    data: records.map((r) => ({
      name: r.userId?.name || "Unknown",
      email: r.userId?.email || "",
      role:
        r.userId?.department || r.userId?.class || r.userId?.userRole || "N/A",
      date: new Date(r.date).toLocaleDateString(),
      markedat: r.markedAt ? new Date(r.markedAt).toLocaleString() : "N/A", // ✅ Changed from checkin/checkout
      status: r.status || "N/A",
    })),
  };
}

async function generateProductivityData(
  user,
  userType,
  startDate,
  endDate,
  employeeEmail,
  department
) {
  let query = { schoolEmail: user.schoolEmail }; // ✅ Changed from companyEmail

  if (startDate && endDate) {
    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);
    query.date = { $gte: start, $lte: end };
  }

  // STUDENT/TEACHER: Only their own data
  if (userType !== "admin") {
    query.userId = user._id; // ✅ Changed from employeeId
  }
  // ADMIN: Filter by user
  else if (employeeEmail && employeeEmail !== "all") {
    // ✅ Check all three models
    let targetUser = await User.findOne({
      email: employeeEmail,
      schoolEmail: user.schoolEmail,
    });

    if (!targetUser) {
      targetUser = await Teacher.findOne({
        email: employeeEmail,
        schoolEmail: user.schoolEmail,
      });
    }

    if (!targetUser) {
      targetUser = await Student.findOne({
        email: employeeEmail,
        schoolEmail: user.schoolEmail,
      });
    }

    if (targetUser) query.userId = targetUser._id;
  }
  // ADMIN: Filter by department
  else if (department) {
    const teachers = await Teacher.find({
      schoolEmail: user.schoolEmail,
      department: department,
      isActive: true,
    });
    const students = await Student.find({
      schoolEmail: user.schoolEmail,
      class: department,
      isActive: true,
    });
    const allUsers = [...teachers, ...students];
    query.userId = { $in: allUsers.map((e) => e._id) };
  }

  // ✅ Use userId instead of employeeId
  const records = await Attendance.find(query).populate(
    "userId",
    "name email userRole class section department education"
  );

  const grouped = {};
  records.forEach((record) => {
    const userId = record.userId?._id.toString();
    if (!userId) return;
    if (!grouped[userId]) {
      grouped[userId] = {
        name: record.userId.name,
        email: record.userId.email,
        role:
          record.userId.department ||
          record.userId.class ||
          record.userId.userRole,
        totalDays: 0,
        presentDays: 0,
        absentDays: 0,
      };
    }
    grouped[userId].totalDays++;
    if (record.status === "Present") {
      grouped[userId].presentDays++;
    } else {
      grouped[userId].absentDays++;
    }
  });

  const productivityData = Object.values(grouped).map((item) => ({
    name: item.name,
    email: item.email,
    role: item.role,
    totaldays: item.totalDays,
    presentdays: item.presentDays,
    absentdays: item.absentDays,
    attendancerate: item.totalDays
      ? `${Math.round((item.presentDays / item.totalDays) * 100)}%`
      : "0%",
  }));

  return { data: productivityData };
}

function generateCSV(data, headers) {
  let csvContent = headers.join(",") + "\n";
  data.forEach((item) => {
    const row = headers.map((header) => {
      const key = header.toLowerCase().replace(/[^a-z0-9]/g, "");
      const value = item[key] !== undefined ? item[key] : "";
      return `"${value}"`;
    });
    csvContent += row.join(",") + "\n";
  });
  return csvContent;
}

module.exports = {
  getAttendanceReport,
  getProductivityReport,
  exportReport,
};
