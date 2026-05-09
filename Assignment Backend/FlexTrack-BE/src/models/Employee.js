const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const employeeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false,
    },
    companyEmail: { type: String, required: true, index: true },
    userRole: { type: String, default: "employee" },
    specificRole: { type: String, default: "" },
    shift: { type: String, default: "" },
    payType: { type: String, default: "" },
    payAmount: { type: Number, default: 0 },
    currency: { type: String, default: "€" },
    weeklyHours: { type: Number, default: 0 },
    employmentType: { type: String, default: "" },
    employmentDuration: { type: String, default: "" },
    profileImage: { type: String, default: "" },
    onboardingNotes: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
    registeredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    lastLogin: { type: Date },
    resetPasswordToken: String,
    resetPasswordExpire: Date,
  },
  { timestamps: true }
);

// Hash password before saving
employeeSchema.pre("save", async function (next) {
  if (!this.isModified("password")) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password method
employeeSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model("Employee", employeeSchema);
