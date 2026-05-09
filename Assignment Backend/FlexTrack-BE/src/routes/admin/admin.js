const express = require("express");
const router = express.Router();
const {
  getAllAdmins,
  getMainAdmin,
  getAllEmployees,
  getEmployeeById,
  resetAllData,
  getStats,
} = require("../controllers/adminController");
const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

// Public routes
router.get("/main-admin", getMainAdmin);
router.get("/stats", getStats);

// DANGER: Reset route (use only for testing)
router.delete("/reset-all", resetAllData);

// Protected routes (Admin only)
router.get("/admins", protect, authorize("admin"), getAllAdmins);
router.get("/employees", protect, authorize("admin"), getAllEmployees);
router.get("/employees/:id", protect, getEmployeeById);

module.exports = router;
