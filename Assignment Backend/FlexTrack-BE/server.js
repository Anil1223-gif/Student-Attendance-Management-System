require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./src/config/db");

const app = express();

// Connect to MongoDB
connectDB();

// Middleware
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",

    // credentials: true,
    // origin: "https://flex-track-mangement.vercel.app", // ✅ Remove trailing slash
    credentials: true,
  })
);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Routes
app.use("/api/auth", require("./src/routes/auth/authRoutes"));
app.use("/api/users", require("./src/routes/users/userRoutes"));
app.use("/api/employees", require("./src/routes/employee/employeeRoutes"));
app.use("/api/attendance", require("./src/routes/attendance/attendanceRoutes"));
app.use("/api/overview", require("./src/routes/overview/overviewRoutes"));
app.use("/api/leaves", require("./src/routes/leave/leaveRoutes"));
app.use(
  "/api/announcements",
  require("./src/routes/announcement/announcementRoutes")
);
app.use("/api/shift", require("./src/routes/shift/shiftRoutes"));
app.use("/api/report", require("./src/routes/report/reportRoutes"));
app.use("/api/settings", require("./src/routes/settings/settingsRoutes"));
app.use(
  "/api/notifications",
  require("./src/routes/notification/notificationRoutes")
); // ADD THIS LINE

// Health check
app.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "FlexTrack API is running",
    timestamp: new Date().toISOString(),
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: "Something went wrong!",
    error: process.env.NODE_ENV === "development" ? err.message : undefined,
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`\n🚀 Server running on port ${PORT}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || "development"}`);
  console.log(`📡 API: http://localhost:${PORT}`);
  console.log(`🏥 Health Check: http://localhost:${PORT}/health\n`);
});
