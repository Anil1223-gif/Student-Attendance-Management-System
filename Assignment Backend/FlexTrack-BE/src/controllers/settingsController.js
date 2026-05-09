const User = require("../models/User");
const Employee = require("../models/Employee");
const { sendSuccess, sendError } = require("../utils/response");
const cloudinary = require("../config/cloudinary");

const Teacher = require("../models/Teacher");
const Student = require("../models/Student");

// Upload image to Cloudinary
const uploadToCloudinary = async (base64Image) => {
  try {
    if (!process.env.CLOUDINARY_CLOUD_NAME) {
      return null;
    }
    const result = await cloudinary.uploader.upload(base64Image, {
      folder: "flextrack/profiles",
      resource_type: "auto",
    });
    return result.secure_url;
  } catch (error) {
    console.error("Cloudinary upload error:", error);
    return null;
  }
};

// @desc    Get user profile
// @route   GET /api/settings/profile
// @access  Private
exports.getProfile = async (req, res) => {
  try {
    let user = await User.findById(req.user.id).select("-password");
    let userType = "admin";

    if (!user) {
      user = await Teacher.findById(req.user.id).select("-password");
      userType = "teacher";
    }

    if (!user) {
      user = await Student.findById(req.user.id).select("-password");
      userType = "student";
    }

    if (!user) {
      // return sendError(res, 404, "User not found");
    }

    return sendSuccess(res, 200, "Profile retrieved successfully", {
      user,
      userType,
    });
  } catch (error) {
    console.error("Get profile error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Update profile image
// @route   PUT /api/settings/profile-image
// @access  Private
exports.updateProfileImage = async (req, res) => {
  try {
    const { profileImage } = req.body;

    if (!profileImage) {
      return sendError(res, 400, "Profile image is required");
    }

    // Upload to Cloudinary if it's a base64 image
    let imageUrl = profileImage;
    if (profileImage.startsWith("data:image")) {
      imageUrl = await uploadToCloudinary(profileImage);
      if (!imageUrl) {
        return sendError(res, 500, "Failed to upload image");
      }
    }

    // Update profile image
    user.profileImage = imageUrl;
    await user.save();

    return sendSuccess(res, 200, "Profile image updated successfully", {
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        profileImage: user.profileImage,
        userRole: user.userRole,
      },
    });
  } catch (error) {
    console.error("Update profile image error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Update company information (Admin only)
// @route   PUT /api/settings/company
// @access  Private (Admin)
exports.updateCompanyInfo = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user || user.userRole !== "admin") {
      return sendError(res, 403, "Access denied. Admin only.");
    }

    const { companyName, companyEmail, companyAddress, timezone } = req.body;

    // Validate required fields
    if (!companyName || !companyEmail || !companyAddress || !timezone) {
      return sendError(res, 400, "All company fields are required");
    }

    // Update company information
    user.companyName = companyName;
    user.companyEmail = companyEmail;
    user.companyAddress = companyAddress;
    user.timezone = timezone;

    await user.save();

    return sendSuccess(res, 200, "Company information updated successfully", {
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        companyName: user.companyName,
        companyEmail: user.companyEmail,
        companyAddress: user.companyAddress,
        timezone: user.timezone,
      },
    });
  } catch (error) {
    console.error("Update company info error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Change password
// @route   PUT /api/settings/password
// @access  Private
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return sendError(
        res,
        400,
        "Current password and new password are required"
      );
    }

    if (newPassword.length < 6) {
      return sendError(
        res,
        400,
        "New password must be at least 6 characters long"
      );
    }

    // Find user with password field
    let user = await User.findById(req.user.id).select("+password");
    let userType = "admin";

    if (!user) {
      user = await Teacher.findById(req.user.id).select("+password");
      userType = "teacher";
    }

    if (!user) {
      user = await Student.findById(req.user.id).select("+password");
      userType = "student";
    }

    if (!user) {
      // return sendError(res, 404, "User not found");
    }

    // Verify current password
    const isPasswordMatch = await user.comparePassword(currentPassword);

    if (!isPasswordMatch) {
      return sendError(res, 401, "Current password is incorrect");
    }

    // Update password
    user.password = newPassword;
    await user.save();

    return sendSuccess(res, 200, "Password changed successfully", {
      message: "Your password has been updated",
    });
  } catch (error) {
    console.error("Change password error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Get notification preferences
// @route   GET /api/settings/notifications
// @access  Private
exports.getNotificationPreferences = async (req, res) => {
  try {
    let user = await User.findById(req.user.id);

    if (!user) {
      user = await Employee.findById(req.user.id);
    }

    if (!user) {
      // return sendError(res, 404, "User not found");
    }

    // Return notification preferences (default values if not set)
    const preferences = {
      emailNotifications: user.emailNotifications ?? true,
      demoNotifications: user.demoNotifications ?? true,
      smsNotifications: user.smsNotifications ?? true,
      alerts: user.alerts ?? true,
    };

    return sendSuccess(
      res,
      200,
      "Notification preferences retrieved successfully",
      { preferences }
    );
  } catch (error) {
    console.error("Get notification preferences error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Update notification preferences
// @route   PUT /api/settings/notifications
// @access  Private
exports.updateNotificationPreferences = async (req, res) => {
  try {
    const { emailNotifications, demoNotifications, smsNotifications, alerts } =
      req.body;

    // Update notification preferences
    if (emailNotifications !== undefined)
      user.emailNotifications = emailNotifications;
    if (demoNotifications !== undefined)
      user.demoNotifications = demoNotifications;
    if (smsNotifications !== undefined)
      user.smsNotifications = smsNotifications;
    if (alerts !== undefined) user.alerts = alerts;

    await user.save();

    // SEND CONFIRMATION EMAIL IF EMAIL NOTIFICATIONS WERE JUST ENABLED
    // SEND CONFIRMATION EMAIL IF EMAIL NOTIFICATIONS WERE JUST ENABLED

    return sendSuccess(
      res,
      200,
      "Notification preferences updated successfully",
      {
        preferences: {
          emailNotifications: user.emailNotifications,
          demoNotifications: user.demoNotifications,
          smsNotifications: user.smsNotifications,
          alerts: user.alerts,
        },
      }
    );
  } catch (error) {
    console.error("Update notification preferences error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Get employment details (Employee only)
// @route   GET /api/settings/employment
// @access  Private (Employee)
exports.getEmploymentDetails = async (req, res) => {
  try {
    const employee = await Employee.findById(req.user.id).select("-password");

    if (!employee) {
      return sendError(res, 404, "Employee not found");
    }

    return sendSuccess(res, 200, "Employment details retrieved successfully", {
      employmentDetails: {
        employmentType: employee.employmentType,
        shift: employee.shift,
        weeklyHours: employee.weeklyHours,
        payType: employee.payType,
        currency: employee.currency,
        payAmount: employee.payAmount,
      },
    });
  } catch (error) {
    console.error("Get employment details error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};
// @desc    Test email notification
// @route   POST /api/settings/test-email
// @access  Private

module.exports = exports;
