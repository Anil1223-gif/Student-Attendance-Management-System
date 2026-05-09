const mongoose = require("mongoose");

const leaveBalanceSchema = new mongoose.Schema(
  {
    employeeEmail: {
      type: String,
      required: true,
      lowercase: true,
      unique: true,
      index: true,
    },
    employeeName: {
      type: String,
      required: true,
    },
    companyEmail: {
      type: String,
      required: true,
      index: true,
    },
    totalLeaves: {
      type: Number,
      required: true,
      default: 20,
      min: 0,
    },
    usedLeaves: {
      type: Number,
      default: 0,
      min: 0,
    },
    remainingLeaves: {
      type: Number,
      default: 20,
      min: 0,
    },
    year: {
      type: Number,
      required: true,
      default: () => new Date().getFullYear(),
    },
  },
  {
    timestamps: true,
  }
);

// Compound index
leaveBalanceSchema.index({ employeeEmail: 1, year: 1 }, { unique: true });

// Calculate remaining leaves before saving
leaveBalanceSchema.pre("save", function (next) {
  this.remainingLeaves = Math.max(0, this.totalLeaves - this.usedLeaves);
  next();
});

module.exports = mongoose.model("LeaveBalance", leaveBalanceSchema);
