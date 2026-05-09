const Announcement = require("../models/Announcement");
const Employee = require("../models/Employee");
const User = require("../models/User");
const { createNotification } = require("./notificationController");

// @desc    Create announcement
// @route   POST /api/announcements/create
// @access  Private (Admin)
// @desc    Create announcement
// @route   POST /api/announcements/create
// @access  Private (Admin)
exports.createAnnouncement = async (req, res) => {
  try {
    const admin = await User.findById(req.user.id);

    if (!admin || admin.userRole !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only.",
      });
    }

    const { title, message, priority, expiresAt } = req.body;

    const announcement = await Announcement.create({
      companyEmail: admin.companyEmail,
      title,
      message,
      createdBy: admin._id,
      priority: priority || "medium",
      expiresAt: expiresAt ? new Date(expiresAt) : null,
    });

    // Get all employees in company
    const employees = await Employee.find({
      companyEmail: admin.companyEmail,
      isActive: true,
    });

    // Send notification to all employees
    const notificationPromises = employees.map((employee) =>
      createNotification({
        recipientEmail: employee.email,
        type: "company_announcement",
        title: `📢 ${title}`,
        message: message,
        announcementId: announcement._id,
      })
    );

    await Promise.all(notificationPromises);

    res.status(201).json({
      success: true,
      message: "Announcement created successfully",
      data: announcement,
      notificationsSent: employees.length,
    });
  } catch (error) {
    console.error("Create announcement error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// @desc    Get all announcements
// @route   GET /api/announcements/list
// @access  Private
exports.getAllAnnouncements = async (req, res) => {
  try {
    let companyEmail;

    const admin = await User.findById(req.user.id);
    if (admin && admin.userRole === "admin") {
      companyEmail = admin.companyEmail;
    } else {
      const employee = await Employee.findOne({ email: req.user.email });
      if (employee) {
        companyEmail = employee.companyEmail;
      }
    }

    const now = new Date();
    const announcements = await Announcement.find({
      companyEmail,
      isActive: true,
      $or: [{ expiresAt: null }, { expiresAt: { $gte: now } }],
    })
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: announcements,
      count: announcements.length,
    });
  } catch (error) {
    console.error("Get announcements error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// @desc    Get announcement by ID
// @route   GET /api/announcements/:id
// @access  Private
exports.getAnnouncementById = async (req, res) => {
  try {
    const announcement = await Announcement.findById(req.params.id).populate(
      "createdBy",
      "name email"
    );

    if (!announcement) {
      return res.status(404).json({
        success: false,
        message: "Announcement not found",
      });
    }

    // Check access
    let companyEmail;
    const admin = await User.findById(req.user.id);
    if (admin) {
      companyEmail = admin.companyEmail;
    } else {
      const employee = await Employee.findOne({ email: req.user.email });
      if (employee) {
        companyEmail = employee.companyEmail;
      }
    }

    if (announcement.companyEmail !== companyEmail) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    res.status(200).json({
      success: true,
      data: announcement,
    });
  } catch (error) {
    console.error("Get announcement by ID error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// @desc    Update announcement
// @route   PUT /api/announcements/:id
// @access  Private (Admin)
exports.updateAnnouncement = async (req, res) => {
  try {
    const admin = await User.findById(req.user.id);

    if (!admin || admin.userRole !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only.",
      });
    }

    const announcement = await Announcement.findById(req.params.id);

    if (!announcement) {
      return res.status(404).json({
        success: false,
        message: "Announcement not found",
      });
    }

    if (announcement.companyEmail !== admin.companyEmail) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    const { title, message, priority, expiresAt, isActive } = req.body;

    if (title) announcement.title = title;
    if (message) announcement.message = message;
    if (priority) announcement.priority = priority;
    if (expiresAt !== undefined)
      announcement.expiresAt = expiresAt ? new Date(expiresAt) : null;
    if (isActive !== undefined) announcement.isActive = isActive;

    await announcement.save();

    res.status(200).json({
      success: true,
      message: "Announcement updated successfully",
      data: announcement,
    });
  } catch (error) {
    console.error("Update announcement error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// @desc    Delete announcement
// @route   DELETE /api/announcements/:id
// @access  Private (Admin)
exports.deleteAnnouncement = async (req, res) => {
  try {
    const admin = await User.findById(req.user.id);

    if (!admin || admin.userRole !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only.",
      });
    }

    const announcement = await Announcement.findById(req.params.id);

    if (!announcement) {
      return res.status(404).json({
        success: false,
        message: "Announcement not found",
      });
    }

    if (announcement.companyEmail !== admin.companyEmail) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    await announcement.deleteOne();

    res.status(200).json({
      success: true,
      message: "Announcement deleted successfully",
    });
  } catch (error) {
    console.error("Delete announcement error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// @desc    Get active announcements count
// @route   GET /api/announcements/count
// @access  Private
exports.getAnnouncementsCount = async (req, res) => {
  try {
    let companyEmail;

    const admin = await User.findById(req.user.id);
    if (admin && admin.userRole === "admin") {
      companyEmail = admin.companyEmail;
    } else {
      const employee = await Employee.findOne({ email: req.user.email });
      if (employee) {
        companyEmail = employee.companyEmail;
      }
    }

    const now = new Date();
    const count = await Announcement.countDocuments({
      companyEmail,
      isActive: true,
      $or: [{ expiresAt: null }, { expiresAt: { $gte: now } }],
    });

    res.status(200).json({
      success: true,
      count,
    });
  } catch (error) {
    console.error("Get announcements count error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};
