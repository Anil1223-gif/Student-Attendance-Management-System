const mongoose = require("mongoose");

const shiftRequestSchema = new mongoose.Schema(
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
    profileImage: {
      type: String,
      default: "",
    },

    // Current Information
    currentDepartment: {
      type: String,
      required: true,
    },
    currentShift: {
      type: String,
      required: true,
    },
    currentEmploymentType: {
      type: String,
      required: true,
      enum: ["fulltime", "parttime"],
    },

    // Requested Changes
    requestedShift: {
      type: String,
      required: true,
    },
    requestedEmploymentType: {
      type: String,
      required: true,
      enum: ["fulltime", "parttime"],
    },

    // Date Range
    dateRange: {
      type: [String],
      required: true,
      validate: {
        validator: function (v) {
          return Array.isArray(v) && v.length === 2;
        },
        message: "Date range must have start and end dates",
      },
    },

    // Closed Days (Optional)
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

    // Request Details
    reason: {
      type: String,
      required: true,
      trim: true,
    },
    requestDate: {
      type: Date,
      default: Date.now,
      index: true,
    },

    // Status Management
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      index: true,
    },

    // Decision Tracking
    decisionTime: {
      type: Number,
      default: null,
    },
    reviewedBy: {
      type: String,
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    adminNotes: {
      type: String,
      default: "",
    },

    // Company Information
    companyEmail: {
      type: String,
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for efficient queries
shiftRequestSchema.index({ employeeEmail: 1, status: 1, requestDate: -1 });
shiftRequestSchema.index({ companyEmail: 1, status: 1, requestDate: -1 });

// Auto-cleanup: Remove approved/rejected requests after 24 hours
shiftRequestSchema.methods.shouldBeRemoved = function () {
  if (this.status === "pending") return false;
  if (!this.decisionTime) return false;

  const oneDayInMs = 24 * 60 * 60 * 1000;
  return Date.now() - this.decisionTime > oneDayInMs;
};

// Format date range for display
shiftRequestSchema.methods.getFormattedDateRange = function () {
  if (!this.dateRange || this.dateRange.length !== 2) return null;

  return {
    start: new Date(this.dateRange[0]).toLocaleDateString(),
    end: new Date(this.dateRange[1]).toLocaleDateString(),
  };
};

module.exports = mongoose.model("ShiftRequest", shiftRequestSchema);
