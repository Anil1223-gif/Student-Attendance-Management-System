const mongoose = require("mongoose");

const leaveSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: "userModel",
      required: true,
      index: true,
    },
    userModel: {
      type: String,
      required: true,
      enum: ["User", "Teacher", "Student"],
    },
    userName: {
      type: String,
      required: true,
    },
    userRole: {
      type: String,
      enum: ["teacher", "student"],
      required: true,
    },
    schoolEmail: {
      type: String,
      required: true,
      index: true,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    totalDays: {
      type: Number,
      required: true,
    },
    leaveType: {
      type: String,
      enum: ["sick", "casual", "annual", "emergency"],
      required: true,
    },
    reason: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending",
    },
    adminNotes: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

// Index for school-based queries
leaveSchema.index({ schoolEmail: 1, status: 1, createdAt: -1 });

// Index for user-based queries
leaveSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model("Leave", leaveSchema);
