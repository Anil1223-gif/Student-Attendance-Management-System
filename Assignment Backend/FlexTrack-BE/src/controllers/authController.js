// const User = require("../models/User");
// const Employee = require("../models/Employee");
// const { generateToken } = require("../utils/jwt");
// const { sendSuccess, sendError } = require("../utils/response");
// const cloudinary = require("../config/cloudinary");
// const crypto = require("crypto");
// const sendEmail = require("../utils/sendEmail");

// // Generate Private Admin ID
// const generatePrivateId = () => {
//   const timestamp = Date.now();
//   const randomString = Math.random().toString(36).substr(2, 9).toUpperCase();
//   return `ADMIN-${timestamp}-${randomString}`;
// };

// // Upload image to Cloudinary
// const uploadToCloudinary = async (base64Image) => {
//   try {
//     if (!process.env.CLOUDINARY_CLOUD_NAME) {
//       return null;
//     }
//     const result = await cloudinary.uploader.upload(base64Image, {
//       folder: "flextrack/profiles",
//       resource_type: "auto",
//     });
//     return result.secure_url;
//   } catch (error) {
//     console.error("Cloudinary upload error:", error);
//     return null;
//   }
// };

// // @desc    Register Main Admin (First Time) or Additional Admin
// // @route   POST /api/auth/register-admin
// // @access  Public (for first admin of a company) / Private (for additional admins)
// exports.registerAdmin = async (req, res) => {
//   try {
//     const {
//       name,
//       email,
//       password,
//       specificRole,
//       companyName,
//       companyEmail,
//       companyAddress,
//       timezone,
//       profileImage,
//       adminEmail,
//       adminPassword,
//     } = req.body;

//     // Check if email already exists
//     const emailExists =
//       (await User.findOne({ email })) || (await Employee.findOne({ email }));

//     if (emailExists) {
//       return sendError(res, 400, "Email already registered");
//     }

//     // Check if an admin already exists for this company
//     const companyAdminExists = await User.findOne({
//       companyEmail,
//       userRole: "admin",
//     });

//     // If company admin exists, require verification
//     if (companyAdminExists) {
//       if (!adminEmail || !adminPassword) {
//         return sendError(
//           res,
//           403,
//           "Admin email and password required to register new admins"
//         );
//       }

//       // Find the admin trying to register the new admin
//       const currentAdmin = await User.findOne({
//         email: adminEmail,
//         companyEmail, // Must be from the same company
//         userRole: "admin",
//       }).select("+password");

//       if (!currentAdmin) {
//         return sendError(
//           res,
//           404,
//           "Admin not found or not authorized for this company"
//         );
//       }

//       // Verify the admin's password
//       const isPasswordValid = await currentAdmin.comparePassword(adminPassword);

//       if (!isPasswordValid) {
//         return sendError(res, 401, "Invalid admin password");
//       }
//     }

//     // Upload profile image if provided
//     let imageUrl = "";
//     if (profileImage && profileImage.startsWith("data:image")) {
//       imageUrl = await uploadToCloudinary(profileImage);
//     }

//     // Create admin data
//     const adminData = {
//       name,
//       email,
//       password,
//       userRole: "admin",
//       specificRole,
//       companyName,
//       companyEmail,
//       companyAddress,
//       timezone,
//       profileImage: imageUrl || profileImage || "",
//     };

//     // If this is the first admin for this company, set as main admin
//     if (!companyAdminExists) {
//       adminData.isMainAdmin = true;
//       adminData.privateId = generatePrivateId();
//     }

//     // Create user
//     const admin = await User.create(adminData);

//     // Generate token
//     const token = generateToken({ id: admin._id, role: admin.userRole });

//     // Return response
//     const responseData = {
//       user: {
//         _id: admin._id,
//         name: admin.name,
//         email: admin.email,
//         userRole: admin.userRole,
//         specificRole: admin.specificRole,
//         companyName: admin.companyName,
//         companyEmail: admin.companyEmail,
//         companyAddress: admin.companyAddress,
//         timezone: admin.timezone,
//         profileImage: admin.profileImage,
//         isMainAdmin: admin.isMainAdmin,
//         isActive: admin.isActive,
//         createdAt: admin.createdAt,
//       },
//       token,
//     };

//     if (adminData.isMainAdmin) {
//       responseData.privateId = adminData.privateId;
//     }

//     return sendSuccess(
//       res,
//       201,
//       adminData.isMainAdmin
//         ? "Main admin registered successfully"
//         : "Admin registered successfully",
//       responseData
//     );
//   } catch (error) {
//     console.error("Register admin error:", error);
//     return sendError(
//       res,
//       500,
//       "Server error during registration",
//       error.message
//     );
//   }
// };

// // @desc    Register Employee
// // @route   POST /api/auth/register-employee
// // @access  Private (Admin only)
// exports.registerEmployee = async (req, res) => {
//   try {
//     const {
//       name,
//       email,
//       password,
//       specificRole,
//       employmentType,
//       employmentDuration,
//       shift,
//       weeklyHours,
//       payType,
//       currency,
//       payAmount,
//       onboardingNotes,
//       profileImage,
//       adminEmail,
//       adminPassword,
//     } = req.body;

//     // Verify admin credentials are provided
//     if (!adminEmail || !adminPassword) {
//       return sendError(
//         res,
//         403,
//         "Admin email and password required to register employees"
//       );
//     }

//     // Find the admin who is registering the employee
//     const currentAdmin = await User.findOne({
//       email: adminEmail,
//       userRole: "admin",
//     }).select("+password");

//     if (!currentAdmin) {
//       return sendError(res, 404, "Admin not found with this email");
//     }

//     // Verify the admin's password
//     const isPasswordValid = await currentAdmin.comparePassword(adminPassword);

//     if (!isPasswordValid) {
//       return sendError(res, 401, "Invalid admin password");
//     }

//     // Check if email already exists
//     const emailExists =
//       (await User.findOne({ email })) || (await Employee.findOne({ email }));

//     if (emailExists) {
//       return sendError(res, 400, "Email already registered");
//     }

//     // Upload profile image if provided
//     let imageUrl = "";
//     if (profileImage && profileImage.startsWith("data:image")) {
//       imageUrl = await uploadToCloudinary(profileImage);
//     }

//     // Create employee - link to the admin's company
//     const employee = await Employee.create({
//       name,
//       email,
//       password,
//       userRole: "employee",
//       specificRole,
//       employmentType,
//       employmentDuration,
//       shift,
//       weeklyHours,
//       payType,
//       currency,
//       payAmount,
//       onboardingNotes: onboardingNotes || "",
//       profileImage: imageUrl || profileImage || "",
//       registeredBy: currentAdmin._id,
//       companyEmail: currentAdmin.companyEmail, // Link employee to company
//     });

//     // Generate token
//     const token = generateToken({ id: employee._id, role: employee.userRole });

//     return sendSuccess(res, 201, "Employee registered successfully", {
//       user: {
//         _id: employee._id,
//         name: employee.name,
//         email: employee.email,
//         userRole: employee.userRole,
//         specificRole: employee.specificRole,
//         employmentType: employee.employmentType,
//         employmentDuration: employee.employmentDuration,
//         shift: employee.shift,
//         weeklyHours: employee.weeklyHours,
//         payType: employee.payType,
//         currency: employee.currency,
//         payAmount: employee.payAmount,
//         profileImage: employee.profileImage,
//         isActive: employee.isActive,
//         createdAt: employee.createdAt,
//       },
//       token,
//     });
//   } catch (error) {
//     console.error("Register employee error:", error);
//     return sendError(
//       res,
//       500,
//       "Server error during registration",
//       error.message
//     );
//   }
// };

// // @desc    Login User (Admin or Employee)
// // @route   POST /api/auth/login
// // @access  Public
// exports.login = async (req, res) => {
//   try {
//     const { email, password } = req.body;

//     if (!email || !password) {
//       return sendError(res, 400, "Please provide email and password");
//     }

//     let user = await User.findOne({ email }).select("+password");
//     let userType = "admin";

//     if (!user) {
//       user = await Employee.findOne({ email }).select("+password");
//       userType = "employee";
//     }

//     if (!user) {
//       return sendError(res, 404, "User not found. Please register first.");
//     }

//     if (!user.isActive) {
//       return sendError(
//         res,
//         401,
//         "Account is deactivated. Please contact admin."
//       );
//     }

//     const isPasswordMatch = await user.comparePassword(password);

//     if (!isPasswordMatch) {
//       return sendError(res, 401, "Invalid password. Please try again.");
//     }

//     user.lastLogin = new Date();
//     await user.save();

//     const token = generateToken({ id: user._id, role: user.userRole });

//     const userData = {
//       _id: user._id,
//       name: user.name,
//       email: user.email,
//       userRole: user.userRole,
//       specificRole: user.specificRole,
//       profileImage: user.profileImage,
//       isActive: user.isActive,
//       lastLogin: user.lastLogin,
//       createdAt: user.createdAt,
//     };

//     if (userType === "admin") {
//       userData.companyName = user.companyName;
//       userData.companyEmail = user.companyEmail;
//       userData.companyAddress = user.companyAddress;
//       userData.timezone = user.timezone;
//       userData.isMainAdmin = user.isMainAdmin;
//     }

//     if (userType === "employee") {
//       userData.employmentType = user.employmentType;
//       userData.shift = user.shift;
//       userData.weeklyHours = user.weeklyHours;
//       userData.payType = user.payType;
//       userData.currency = user.currency;
//       userData.payAmount = user.payAmount;
//     }

//     return res.status(200).json({
//       success: true,
//       message: "Login successful",
//       user: userData,
//       token: token,
//       userType: userType,
//     });
//   } catch (error) {
//     console.error("Login error:", error);
//     return sendError(res, 500, "Server error during login", error.message);
//   }
// };

// // @desc    Request Password Reset
// // @route   POST /api/auth/forgot-password
// // @access  Public
// exports.forgotPassword = async (req, res) => {
//   try {
//     const { email } = req.body;

//     if (!email) {
//       return sendError(res, 400, "Please provide an email address");
//     }

//     let user = await User.findOne({ email });
//     let userType = "admin";

//     if (!user) {
//       user = await Employee.findOne({ email });
//       userType = "employee";
//     }

//     if (!user) {
//       return sendError(res, 404, "No user found with this email address");
//     }

//     const resetToken = crypto.randomBytes(32).toString("hex");

//     user.resetPasswordToken = crypto
//       .createHash("sha256")
//       .update(resetToken)
//       .digest("hex");
//     user.resetPasswordExpire = Date.now() + 60 * 60 * 1000;

//     await user.save();

//     const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;

//     const message = `
//       <h2>Password Reset Request</h2>
//       <p>You are receiving this email because you (or someone else) has requested a password reset for your account.</p>
//       <p>Please click on the following link to reset your password:</p>
//       <a href="${resetUrl}" style="display: inline-block; padding: 10px 20px; background-color: #0066FF; color: white; text-decoration: none; border-radius: 5px;">Reset Password</a>
//       <p>This link will expire in 1 hour.</p>
//       <p>If you did not request this, please ignore this email and your password will remain unchanged.</p>
//     `;

//     sendSuccess(res, 200, "Password reset email sent successfully", {
//       message: "Reset link sent to your email",
//     });

//     sendEmail({
//       to: user.email,
//       subject: "Password Reset Request - FlexTrack",
//       html: message,
//     }).catch((emailError) => {
//       console.error("Background email send error:", emailError);
//     });
//   } catch (error) {
//     console.error("Forgot password error:", error);
//     return sendError(res, 500, "Server error", error.message);
//   }
// };

// // @desc    Reset Password
// // @route   POST /api/auth/reset-password/:resetToken
// // @access  Public
// exports.resetPassword = async (req, res) => {
//   try {
//     const { password } = req.body;
//     const { resetToken } = req.params;

//     if (!password) {
//       return sendError(res, 400, "Please provide a new password");
//     }

//     if (password.length < 6) {
//       return sendError(res, 400, "Password must be at least 6 characters long");
//     }

//     const hashedToken = crypto
//       .createHash("sha256")
//       .update(resetToken)
//       .digest("hex");

//     let user = await User.findOne({
//       resetPasswordToken: hashedToken,
//       resetPasswordExpire: { $gt: Date.now() },
//     });

//     let userType = "admin";

//     if (!user) {
//       user = await Employee.findOne({
//         resetPasswordToken: hashedToken,
//         resetPasswordExpire: { $gt: Date.now() },
//       });
//       userType = "employee";
//     }

//     if (!user) {
//       return sendError(res, 400, "Invalid or expired reset token");
//     }

//     user.password = password;
//     user.resetPasswordToken = undefined;
//     user.resetPasswordExpire = undefined;
//     await user.save();

//     const token = generateToken({ id: user._id, role: user.userRole });

//     return sendSuccess(res, 200, "Password reset successful", {
//       message: "Your password has been reset successfully",
//       token,
//       user: {
//         _id: user._id,
//         name: user.name,
//         email: user.email,
//         userRole: user.userRole,
//       },
//     });
//   } catch (error) {
//     console.error("Reset password error:", error);
//     return sendError(res, 500, "Server error", error.message);
//   }
// };

// // @desc    Get Current User
// // @route   GET /api/auth/me
// // @access  Private
// exports.getMe = async (req, res) => {
//   try {
//     return sendSuccess(res, 200, "User retrieved successfully", {
//       user: req.user,
//     });
//   } catch (error) {
//     console.error("Get me error:", error);
//     return sendError(res, 500, "Server error", error.message);
//   }
// };

// // @desc    Verify Admin Credentials (for access modal)
// // @route   POST /api/auth/verify-admin
// // @access  Public
// exports.verifyAdmin = async (req, res) => {
//   try {
//     const { adminEmail, adminPassword } = req.body;

//     if (!adminEmail || !adminPassword) {
//       return sendError(res, 400, "Admin email and password are required");
//     }

//     const admin = await User.findOne({
//       email: adminEmail,
//       userRole: "admin",
//     }).select("+password");

//     if (!admin) {
//       return sendError(res, 404, "Admin not found with this email");
//     }

//     const isPasswordValid = await admin.comparePassword(adminPassword);

//     if (!isPasswordValid) {
//       return sendError(res, 401, "Invalid admin password");
//     }

//     return sendSuccess(res, 200, "Admin verification successful", {
//       admin: {
//         name: admin.name,
//         email: admin.email,
//         companyName: admin.companyName,
//         companyEmail: admin.companyEmail,
//       },
//     });
//   } catch (error) {
//     console.error("Verify admin error:", error);
//     return sendError(res, 500, "Server error", error.message);
//   }
// };
// exports.checkCompany = async (req, res) => {
//   try {
//     const { companyEmail } = req.body;

//     if (!companyEmail) {
//       return sendError(res, 400, "Company email is required");
//     }

//     const companyAdmin = await User.findOne({
//       companyEmail,
//       userRole: "admin",
//     });

//     return sendSuccess(res, 200, "Company check successful", {
//       hasAdmin: !!companyAdmin,
//       companyEmail,
//     });
//   } catch (error) {
//     console.error("Check company error:", error);
//     return sendError(res, 500, "Server error", error.message);
//   }
// };

// // @desc    Check if any main admin exists in the system
// // @route   GET /api/auth/check-main-admin
// // @access  Public
// exports.checkMainAdmin = async (req, res) => {
//   try {
//     const mainAdmin = await User.findOne({ isMainAdmin: true });

//     return sendSuccess(res, 200, "Main admin check successful", {
//       hasMainAdmin: !!mainAdmin,
//     });
//   } catch (error) {
//     console.error("Check main admin error:", error);
//     return sendError(res, 500, "Server error", error.message);
//   }
// };
// // @desc    Login User (Admin or Employee)
// // @route   POST /api/auth/login
// // @access  Public
// exports.login = async (req, res) => {
//   try {
//     const { email, password } = req.body;

//     if (!email || !password) {
//       return sendError(res, 400, "Please provide email and password");
//     }

//     let user = await User.findOne({ email }).select("+password");
//     let userType = "admin";

//     if (!user) {
//       user = await Employee.findOne({ email }).select("+password");
//       userType = "employee";
//     }

//     if (!user) {
//       return sendError(res, 404, "User not found. Please register first.");
//     }

//     if (!user.isActive) {
//       return sendError(
//         res,
//         401,
//         "Account is deactivated. Please contact admin."
//       );
//     }

//     // ADD THIS CHECK
//     if (!user.password) {
//       return sendError(
//         res,
//         500,
//         "Account password not set. Please contact admin to reset your account."
//       );
//     }

//     // ADD THIS CHECK
//     if (typeof user.comparePassword !== "function") {
//       return sendError(res, 500, "Authentication error. Please contact admin.");
//     }

//     const isPasswordMatch = await user.comparePassword(password);

//     if (!isPasswordMatch) {
//       return sendError(res, 401, "Invalid password. Please try again.");
//     }

//     user.lastLogin = new Date();
//     await user.save();

//     const token = generateToken({
//       id: user._id.toString(),
//       role: user.userRole,
//       email: user.email,
//     });

//     const userData = {
//       _id: user._id,
//       name: user.name,
//       email: user.email,
//       userRole: user.userRole,
//       specificRole: user.specificRole,
//       profileImage: user.profileImage,
//       isActive: user.isActive,
//       lastLogin: user.lastLogin,
//       createdAt: user.createdAt,
//     };

//     if (userType === "admin") {
//       userData.companyName = user.companyName;
//       userData.companyEmail = user.companyEmail;
//       userData.companyAddress = user.companyAddress;
//       userData.timezone = user.timezone;
//       userData.isMainAdmin = user.isMainAdmin;
//     }

//     if (userType === "employee") {
//       userData.employmentType = user.employmentType;
//       userData.shift = user.shift;
//       userData.weeklyHours = user.weeklyHours;
//       userData.payType = user.payType;
//       userData.currency = user.currency;
//       userData.payAmount = user.payAmount;
//     }

//     return res.status(200).json({
//       success: true,
//       message: "Login successful",
//       user: userData,
//       token: token,
//       userType: userType,
//     });
//   } catch (error) {
//     console.error("Login error:", error);
//     return sendError(res, 500, "Server error during login", error.message);
//   }
// };
const User = require("../models/User");
const Teacher = require("../models/Teacher");
const Student = require("../models/Student");
const { generateToken } = require("../utils/jwt");
const { sendSuccess, sendError } = require("../utils/response");
const cloudinary = require("../config/cloudinary");
const crypto = require("crypto");
const sendEmail = require("../utils/sendEmail");

// Generate Private Admin ID
const generatePrivateId = () => {
  const timestamp = Date.now();
  const randomString = Math.random().toString(36).substr(2, 9).toUpperCase();
  return `ADMIN-${timestamp}-${randomString}`;
};

// Upload image to Cloudinary
const uploadToCloudinary = async (base64Image) => {
  try {
    if (!process.env.CLOUDINARY_CLOUD_NAME) {
      return null;
    }
    const result = await cloudinary.uploader.upload(base64Image, {
      folder: "school-attendance/profiles",
      resource_type: "auto",
    });
    return result.secure_url;
  } catch (error) {
    console.error("Cloudinary upload error:", error);
    return null;
  }
};

// @desc    Register Main Admin (First Time) or Additional Admin
// @route   POST /api/auth/register-admin
// @access  Public (for first admin) / Private (for additional admins)
exports.registerAdmin = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      specificRole,
      schoolName,
      schoolEmail,
      schoolAddress,
      timezone,
      profileImage,
      adminEmail,
      adminPassword,
    } = req.body;

    // Check if email already exists
    const emailExists =
      (await User.findOne({ email })) ||
      (await Teacher.findOne({ email })) ||
      (await Student.findOne({ email }));

    if (emailExists) {
      return sendError(res, 400, "Email already registered");
    }

    // Check if an admin already exists for this school
    const schoolAdminExists = await User.findOne({
      schoolEmail,
      userRole: "admin",
    });

    // If school admin exists, require verification
    if (schoolAdminExists) {
      if (!adminEmail || !adminPassword) {
        return sendError(
          res,
          403,
          "Admin email and password required to register new admins"
        );
      }

      const currentAdmin = await User.findOne({
        email: adminEmail,
        schoolEmail,
        userRole: "admin",
      }).select("+password");

      if (!currentAdmin) {
        return sendError(
          res,
          404,
          "Admin not found or not authorized for this school"
        );
      }

      const isPasswordValid = await currentAdmin.comparePassword(adminPassword);

      if (!isPasswordValid) {
        return sendError(res, 401, "Invalid admin password");
      }
    }

    // Upload profile image if provided
    let imageUrl = "";
    if (profileImage && profileImage.startsWith("data:image")) {
      imageUrl = await uploadToCloudinary(profileImage);
    }

    // Create admin data
    const adminData = {
      name,
      email,
      password,
      userRole: "admin",
      specificRole,
      schoolName,
      schoolEmail,
      schoolAddress,
      timezone,
      profileImage: imageUrl || profileImage || "",
    };

    // If this is the first admin for this school, set as main admin
    if (!schoolAdminExists) {
      adminData.isMainAdmin = true;
      adminData.privateId = generatePrivateId();
    }

    // Create user
    const admin = await User.create(adminData);

    // Generate token
    const token = generateToken({ id: admin._id, role: admin.userRole });

    // Return response
    const responseData = {
      user: {
        _id: admin._id,
        name: admin.name,
        email: admin.email,
        userRole: admin.userRole,
        specificRole: admin.specificRole,
        schoolName: admin.schoolName,
        schoolEmail: admin.schoolEmail,
        schoolAddress: admin.schoolAddress,
        timezone: admin.timezone,
        profileImage: admin.profileImage,
        isMainAdmin: admin.isMainAdmin,
        isActive: admin.isActive,
        createdAt: admin.createdAt,
      },
      token,
    };

    if (adminData.isMainAdmin) {
      responseData.privateId = adminData.privateId;
    }

    return sendSuccess(
      res,
      201,
      adminData.isMainAdmin
        ? "Main admin registered successfully"
        : "Admin registered successfully",
      responseData
    );
  } catch (error) {
    console.error("Register admin error:", error);
    return sendError(
      res,
      500,
      "Server error during registration",
      error.message
    );
  }
};

// @desc    Register Teacher
// @route   POST /api/auth/register-teacher
// @access  Private (Admin only)
exports.registerTeacher = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      education,
      yearsOfExperience,
      department,
      salary,
      currency,
      profileImage,
      adminEmail,
      adminPassword,
    } = req.body;

    // Verify admin credentials are provided
    if (!adminEmail || !adminPassword) {
      return sendError(
        res,
        403,
        "Admin email and password required to register teachers"
      );
    }

    // Find the admin who is registering the teacher
    const currentAdmin = await User.findOne({
      email: adminEmail,
      userRole: "admin",
    }).select("+password");

    if (!currentAdmin) {
      return sendError(res, 404, "Admin not found with this email");
    }

    // Verify the admin's password
    const isPasswordValid = await currentAdmin.comparePassword(adminPassword);

    if (!isPasswordValid) {
      return sendError(res, 401, "Invalid admin password");
    }

    // Check if email already exists
    const emailExists =
      (await User.findOne({ email })) ||
      (await Teacher.findOne({ email })) ||
      (await Student.findOne({ email }));

    if (emailExists) {
      return sendError(res, 400, "Email already registered");
    }

    // Upload profile image if provided
    let imageUrl = "";
    if (profileImage && profileImage.startsWith("data:image")) {
      imageUrl = await uploadToCloudinary(profileImage);
    }

    // Create teacher
    const teacher = await Teacher.create({
      name,
      email,
      password,
      userRole: "teacher",
      education,
      yearsOfExperience,
      department,
      salary,
      currency,
      profileImage: imageUrl || profileImage || "",
      registeredBy: currentAdmin._id,
      schoolEmail: currentAdmin.schoolEmail,
    });

    // Generate token
    const token = generateToken({ id: teacher._id, role: teacher.userRole });

    return sendSuccess(res, 201, "Teacher registered successfully", {
      user: {
        _id: teacher._id,
        name: teacher.name,
        email: teacher.email,
        userRole: teacher.userRole,
        education: teacher.education,
        yearsOfExperience: teacher.yearsOfExperience,
        department: teacher.department,
        salary: teacher.salary,
        currency: teacher.currency,
        profileImage: teacher.profileImage,
        isActive: teacher.isActive,
        createdAt: teacher.createdAt,
      },
      token,
    });
  } catch (error) {
    console.error("Register teacher error:", error);
    return sendError(
      res,
      500,
      "Server error during registration",
      error.message
    );
  }
};

// @desc    Register Student
// @route   POST /api/auth/register-student
// @access  Private (Admin only)
exports.registerStudent = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      class: studentClass,
      section,
      rollNumber,
      dateOfBirth,
      bloodGroup,
      parentName,
      parentPhone,
      parentEmail,
      admissionDate,
      profileImage,
      adminEmail,
      adminPassword,
    } = req.body;

    // Verify admin credentials are provided
    if (!adminEmail || !adminPassword) {
      return sendError(
        res,
        403,
        "Admin email and password required to register students"
      );
    }

    // Find the admin who is registering the student
    const currentAdmin = await User.findOne({
      email: adminEmail,
      userRole: "admin",
    }).select("+password");

    if (!currentAdmin) {
      return sendError(res, 404, "Admin not found with this email");
    }

    // Verify the admin's password
    const isPasswordValid = await currentAdmin.comparePassword(adminPassword);

    if (!isPasswordValid) {
      return sendError(res, 401, "Invalid admin password");
    }

    // Check if email already exists
    const emailExists =
      (await User.findOne({ email })) ||
      (await Teacher.findOne({ email })) ||
      (await Student.findOne({ email }));

    if (emailExists) {
      return sendError(res, 400, "Email already registered");
    }

    // Upload profile image if provided
    let imageUrl = "";
    if (profileImage && profileImage.startsWith("data:image")) {
      imageUrl = await uploadToCloudinary(profileImage);
    }

    // Create student
    const student = await Student.create({
      name,
      email,
      password,
      userRole: "student",
      class: studentClass,
      section,
      rollNumber,
      dateOfBirth,
      bloodGroup,
      parentName,
      parentPhone,
      parentEmail,
      admissionDate,
      profileImage: imageUrl || profileImage || "",
      registeredBy: currentAdmin._id,
      schoolEmail: currentAdmin.schoolEmail,
    });

    // Generate token
    const token = generateToken({ id: student._id, role: student.userRole });

    return sendSuccess(res, 201, "Student registered successfully", {
      user: {
        _id: student._id,
        name: student.name,
        email: student.email,
        userRole: student.userRole,
        class: student.class,
        section: student.section,
        rollNumber: student.rollNumber,
        dateOfBirth: student.dateOfBirth,
        bloodGroup: student.bloodGroup,
        parentName: student.parentName,
        parentPhone: student.parentPhone,
        parentEmail: student.parentEmail,
        admissionDate: student.admissionDate,
        profileImage: student.profileImage,
        isActive: student.isActive,
        createdAt: student.createdAt,
      },
      token,
    });
  } catch (error) {
    console.error("Register student error:", error);
    return sendError(
      res,
      500,
      "Server error during registration",
      error.message
    );
  }
};

// @desc    Login User (Admin, Teacher, or Student)
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return sendError(res, 400, "Please provide email and password");
    }

    let user = await User.findOne({ email }).select("+password");
    let userType = "admin";

    if (!user) {
      user = await Teacher.findOne({ email }).select("+password");
      userType = "teacher";
    }

    if (!user) {
      user = await Student.findOne({ email }).select("+password");
      userType = "student";
    }

    if (!user) {
      return sendError(res, 404, "User not found. Please register first.");
    }

    if (!user.isActive) {
      return sendError(
        res,
        401,
        "Account is deactivated. Please contact admin."
      );
    }

    if (!user.password) {
      return sendError(
        res,
        500,
        "Account password not set. Please contact admin to reset your account."
      );
    }

    if (typeof user.comparePassword !== "function") {
      return sendError(res, 500, "Authentication error. Please contact admin.");
    }

    const isPasswordMatch = await user.comparePassword(password);

    if (!isPasswordMatch) {
      return sendError(res, 401, "Invalid password. Please try again.");
    }

    user.lastLogin = new Date();
    await user.save();

    const token = generateToken({
      id: user._id.toString(),
      role: user.userRole,
      email: user.email,
    });

    const userData = {
      _id: user._id,
      name: user.name,
      email: user.email,
      userRole: user.userRole,
      profileImage: user.profileImage,
      isActive: user.isActive,
      lastLogin: user.lastLogin,
      createdAt: user.createdAt,
    };

    if (userType === "admin") {
      userData.specificRole = user.specificRole;
      userData.schoolName = user.schoolName;
      userData.schoolEmail = user.schoolEmail;
      userData.schoolAddress = user.schoolAddress;
      userData.timezone = user.timezone;
      userData.isMainAdmin = user.isMainAdmin;
    }

    if (userType === "teacher") {
      userData.education = user.education;
      userData.yearsOfExperience = user.yearsOfExperience;
      userData.department = user.department;
      userData.salary = user.salary;
      userData.currency = user.currency;
    }

    if (userType === "student") {
      userData.class = user.class;
      userData.section = user.section;
      userData.rollNumber = user.rollNumber;
      userData.dateOfBirth = user.dateOfBirth;
      userData.bloodGroup = user.bloodGroup;
      userData.parentName = user.parentName;
      userData.parentPhone = user.parentPhone;
      userData.parentEmail = user.parentEmail;
      userData.admissionDate = user.admissionDate;
    }

    return res.status(200).json({
      success: true,
      message: "Login successful",
      user: userData,
      token: token,
      userType: userType,
    });
  } catch (error) {
    console.error("Login error:", error);
    return sendError(res, 500, "Server error during login", error.message);
  }
};

// @desc    Request Password Reset
// @route   POST /api/auth/forgot-password
// @access  Public
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return sendError(res, 400, "Please provide an email address");
    }

    let user = await User.findOne({ email });
    let userType = "admin";

    if (!user) {
      user = await Teacher.findOne({ email });
      userType = "teacher";
    }

    if (!user) {
      user = await Student.findOne({ email });
      userType = "student";
    }

    if (!user) {
      return sendError(res, 404, "No user found with this email address");
    }

    const resetToken = crypto.randomBytes(32).toString("hex");

    user.resetPasswordToken = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");
    user.resetPasswordExpire = Date.now() + 60 * 60 * 1000;

    await user.save();

    const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;

    const message = `
      <h2>Password Reset Request</h2>
      <p>You are receiving this email because you (or someone else) has requested a password reset for your account.</p>
      <p>Please click on the following link to reset your password:</p>
      <a href="${resetUrl}" style="display: inline-block; padding: 10px 20px; background-color: #0066FF; color: white; text-decoration: none; border-radius: 5px;">Reset Password</a>
      <p>This link will expire in 1 hour.</p>
      <p>If you did not request this, please ignore this email and your password will remain unchanged.</p>
    `;

    sendSuccess(res, 200, "Password reset email sent successfully", {
      message: "Reset link sent to your email",
    });

    sendEmail({
      to: user.email,
      subject: "Password Reset Request - School Attendance System",
      html: message,
    }).catch((emailError) => {
      console.error("Background email send error:", emailError);
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Reset Password
// @route   POST /api/auth/reset-password/:resetToken
// @access  Public
exports.resetPassword = async (req, res) => {
  try {
    const { password } = req.body;
    const { resetToken } = req.params;

    if (!password) {
      return sendError(res, 400, "Please provide a new password");
    }

    if (password.length < 6) {
      return sendError(res, 400, "Password must be at least 6 characters long");
    }

    const hashedToken = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");

    let user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: Date.now() },
    });

    let userType = "admin";

    if (!user) {
      user = await Teacher.findOne({
        resetPasswordToken: hashedToken,
        resetPasswordExpire: { $gt: Date.now() },
      });
      userType = "teacher";
    }

    if (!user) {
      user = await Student.findOne({
        resetPasswordToken: hashedToken,
        resetPasswordExpire: { $gt: Date.now() },
      });
      userType = "student";
    }

    if (!user) {
      return sendError(res, 400, "Invalid or expired reset token");
    }

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    const token = generateToken({ id: user._id, role: user.userRole });

    return sendSuccess(res, 200, "Password reset successful", {
      message: "Your password has been reset successfully",
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        userRole: user.userRole,
      },
    });
  } catch (error) {
    console.error("Reset password error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Get Current User
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
  try {
    return sendSuccess(res, 200, "User retrieved successfully", {
      user: req.user,
    });
  } catch (error) {
    console.error("Get me error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Verify Admin Credentials
// @route   POST /api/auth/verify-admin
// @access  Public
exports.verifyAdmin = async (req, res) => {
  try {
    const { adminEmail, adminPassword } = req.body;

    if (!adminEmail || !adminPassword) {
      return sendError(res, 400, "Admin email and password are required");
    }

    const admin = await User.findOne({
      email: adminEmail,
      userRole: "admin",
    }).select("+password");

    if (!admin) {
      return sendError(res, 404, "Admin not found with this email");
    }

    const isPasswordValid = await admin.comparePassword(adminPassword);

    if (!isPasswordValid) {
      return sendError(res, 401, "Invalid admin password");
    }

    return sendSuccess(res, 200, "Admin verification successful", {
      admin: {
        name: admin.name,
        email: admin.email,
        schoolName: admin.schoolName,
        schoolEmail: admin.schoolEmail,
      },
    });
  } catch (error) {
    console.error("Verify admin error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};

// @desc    Check if main admin exists
// @route   GET /api/auth/check-main-admin
// @access  Public
exports.checkMainAdmin = async (req, res) => {
  try {
    const mainAdmin = await User.findOne({ isMainAdmin: true });

    return sendSuccess(res, 200, "Main admin check successful", {
      hasMainAdmin: !!mainAdmin,
    });
  } catch (error) {
    console.error("Check main admin error:", error);
    return sendError(res, 500, "Server error", error.message);
  }
};
