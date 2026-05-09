// const express = require("express");
// const router = express.Router();
// const {
//   getAllEmployees,
//   getEmployeeById,
//   updateEmployee,
//   deleteEmployee,
//   getEmployeesCount,
// } = require("../../controllers/employeeController");
// const { protect } = require("../../middleware/authMiddleware");
// const { authorize } = require("../../middleware/roleMiddleware");

// router.get("/count", protect, getEmployeesCount);
// // ✅ ADD THIS NEW ROUTE FOR SHIFT MANAGEMENT
// router.get("/all", protect, authorize("admin"), async (req, res) => {
//   try {
//     const User = require("../../models/User");
//     const Employee = require("../../models/Employee");

//     const admin = await User.findById(req.user.id);

//     if (!admin || admin.userRole !== "admin") {
//       return res.status(403).json({
//         success: false,
//         message: "Access denied. Admin only.",
//       });
//     }

//     const employees = await Employee.find({
//       companyEmail: admin.companyEmail,
//       isActive: true,
//     })
//       .select(
//         "name email specificRole shift customShift employmentType weeklyHours profileImage"
//       )
//       .lean();

//     return res.status(200).json({
//       success: true,
//       message: "Employees retrieved",
//       data: {
//         employees,
//         count: employees.length,
//       },
//     });
//   } catch (error) {
//     console.error("Get employees error:", error);
//     return res.status(500).json({
//       success: false,
//       message: "Server error",
//       error: error.message,
//     });
//   }
// });

// // Both admin and employee can access (NO authorize middleware!)
// router.get("/list", protect, getAllEmployees);
// router.get("/:id", protect, getEmployeeById);

// // Admin only routes
// router.put("/:id", protect, authorize("admin"), updateEmployee);
// // router.delete("/:id", protect, authorize("admin"), deleteEmployee);
// router.delete("/:emailOrId", protect, deleteEmployee);

// module.exports = router;

const express = require("express");
const router = express.Router();
const {
  getAllEmployees,
  getEmployeeById,
  updateEmployee,
  deleteEmployee,
  getEmployeesCount,
} = require("../../controllers/employeeController");
const { protect } = require("../../middleware/authMiddleware");
const { authorize } = require("../../middleware/roleMiddleware");

// ✅ CRITICAL: Static routes MUST come BEFORE dynamic routes with params
// Step 1: Put all /word routes first
router.get("/count", protect, getEmployeesCount);

router.get("/all", protect, authorize("admin"), async (req, res) => {
  try {
    const User = require("../../models/User");
    const Employee = require("../../models/Employee");

    const admin = await User.findById(req.user.id);

    if (!admin || admin.userRole !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only.",
      });
    }

    const employees = await Employee.find({
      companyEmail: admin.companyEmail,
      isActive: true,
    })
      .select(
        "name email specificRole shift customShift employmentType weeklyHours profileImage"
      )
      .lean();

    return res.status(200).json({
      success: true,
      message: "Employees retrieved",
      data: {
        employees,
        count: employees.length,
      },
    });
  } catch (error) {
    console.error("Get employees error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
});

router.get("/list", protect, getAllEmployees);

// Step 2: PUT and DELETE with :emailOrId come next
router.put("/:id", protect, authorize("admin"), updateEmployee);

router.delete("/:id", protect, authorize("admin"), deleteEmployee);

// Step 3: GET by :id comes LAST (most generic dynamic route)
router.get("/:id", protect, getEmployeeById);

module.exports = router;
