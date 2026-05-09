const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Teacher = require("../models/Teacher"); // ADD THIS
const Student = require("../models/Student"); // ADD THIS
const { sendError } = require("../utils/response");

exports.protect = async (req, res, next) => {
  try {
    let token;

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return sendError(res, 401, "Not authorized, no token");
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // ✅ Check all three models
    let user = await User.findById(decoded.id).select("-password");

    if (!user) {
      user = await Teacher.findById(decoded.id).select("-password");
    }

    if (!user) {
      user = await Student.findById(decoded.id).select("-password");
    }

    if (!user) {
      return sendError(res, 404, "User not found");
    }

    req.user = user;
    next();
  } catch (error) {
    console.error("Auth middleware error:", error);
    return sendError(res, 401, "Not authorized, token failed");
  }
};
