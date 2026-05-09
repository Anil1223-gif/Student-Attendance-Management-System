const express = require("express");
const router = express.Router();
const {
  getMyNotifications,
  markAsRead,
  deleteNotification,
  getUnreadCount,
  markAllAsRead,
  getRecentNotifications,
} = require("../../controllers/notificationController");
const { protect } = require("../../middleware/authMiddleware");

// All routes require authentication
router.get("/list", protect, getMyNotifications);
router.get("/unread-count", protect, getUnreadCount);
router.put("/mark-all-read", protect, markAllAsRead);
router.put("/:id/read", protect, markAsRead);
router.delete("/:id", protect, deleteNotification);
router.get("/recent", protect, getRecentNotifications);
module.exports = router;
