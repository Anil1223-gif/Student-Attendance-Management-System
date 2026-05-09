const express = require("express");
const router = express.Router();
const {
  createAnnouncement,
  getAllAnnouncements,
  deleteAnnouncement,
  updateAnnouncement,
} = require("../../controllers/announcementController");
const { protect } = require("../../middleware/authMiddleware");
const { authorize } = require("../../middleware/roleMiddleware");

// Both admin and employee can view
router.get("/list", protect, getAllAnnouncements);

// Admin only routes
router.post("/create", protect, authorize("admin"), createAnnouncement);
router.put("/:id", protect, authorize("admin"), updateAnnouncement);
router.delete("/:id", protect, authorize("admin"), deleteAnnouncement);

module.exports = router;
