const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const studentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false,
    },
    userRole: {
      type: String,
      default: "student",
    },
    class: {
      type: String,
      required: [true, "Class is required"],
    },
    section: {
      type: String,
      required: [true, "Section is required"],
    },
    rollNumber: {
      type: String,
      required: [true, "Roll number is required"],
    },
    dateOfBirth: {
      type: Date,
      required: [true, "Date of birth is required"],
    },
    bloodGroup: {
      type: String,
    },
    parentName: {
      type: String,
      required: [true, "Parent name is required"],
    },
    parentPhone: {
      type: String,
      required: [true, "Parent phone is required"],
    },
    parentEmail: {
      type: String,
      required: [true, "Parent email is required"],
    },
    admissionDate: {
      type: Date,
      required: [true, "Admission date is required"],
    },
    profileImage: {
      type: String,
      default: "",
    },
    schoolEmail: {
      type: String,
      required: [true, "School email is required"],
    },
    registeredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLogin: {
      type: Date,
    },
    resetPasswordToken: String,
    resetPasswordExpire: Date,
  },
  {
    timestamps: true,
  }
);

// Hash password before saving
studentSchema.pre("save", async function (next) {
  if (!this.isModified("password") || !this.password) {
    return next();
  }

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method
studentSchema.methods.comparePassword = async function (enteredPassword) {
  if (!enteredPassword || !this.password) {
    return false;
  }
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model("Student", studentSchema);
