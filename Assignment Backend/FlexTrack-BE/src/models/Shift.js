const mongoose = require("mongoose");

const shiftSchema = new mongoose.Schema(
  {
    // Employee Information
    employeeEmail: {
      type: String,
      required: true,
      lowercase: true,
      index: true,
    },
    employeeName: {
      type: String,
      required: true,
    },

    // Shift Assignment Details
    shift: {
      type: String,
      required: true,
      enum: ["morning", "afternoon", "evening", "closed", "custom"],
    },
    customShift: {
      type: String,
      default: "",
    },

    // Date Range
    startDate: {
      type: Date,
      required: true,
      index: true,
    },
    endDate: {
      type: Date,
      required: true,
      index: true,
    },

    // Closed Days (Weekly Schedule)
    closedDays: {
      type: [String],
      default: [],
      enum: [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday",
      ],
    },

    // Assignment Metadata
    assignedBy: {
      type: String,
      required: true,
    },
    assignedDate: {
      type: Date,
      default: Date.now,
    },

    // Company Information
    companyEmail: {
      type: String,
      required: true,
      index: true,
    },

    // Status
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for efficient queries
shiftSchema.index({ employeeEmail: 1, startDate: 1, endDate: 1 });
shiftSchema.index({ companyEmail: 1, startDate: -1 });
shiftSchema.index({ assignedBy: 1, createdAt: -1 });

// Helper method to check if a specific day is closed
shiftSchema.methods.isDayClosed = function (dayName) {
  return this.closedDays.includes(dayName);
};

// Helper method to check if shift is active for a given date
shiftSchema.methods.isActiveOnDate = function (date) {
  const checkDate = new Date(date);
  checkDate.setHours(0, 0, 0, 0);

  const start = new Date(this.startDate);
  start.setHours(0, 0, 0, 0);

  const end = new Date(this.endDate);
  end.setHours(23, 59, 59, 999);

  return checkDate >= start && checkDate <= end;
};

module.exports = mongoose.model("Shift", shiftSchema);
