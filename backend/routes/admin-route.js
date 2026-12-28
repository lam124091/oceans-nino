import express from "express";

import * as adminController from "../controllers/adminController.js";
import requirePermission from "../middlewares/requirePermission.js";
import verifyToken from "../middlewares/verifyToken.js";

const router = express.Router();

// Tổng quan Dashboard (4 KPI, biểu đồ doanh thu theo ngày, top sân, việc cần xử lý ngay)
// Query: ?period=7d|30d|month hoặc ?from=YYYY-MM-DD&to=YYYY-MM-DD
router.get(
  "/dashboard",
  verifyToken,
  requirePermission("stats:view_system"),
  adminController.getDashboardStats,
);

// Quản lý Player (gom Account + User + Player + Team hiện tại)
// Query: ?search=&status=&position=&skillLevel=&isLookingForTeam=&page=&limit=
router.get(
  "/players",
  verifyToken,
  requirePermission("user:manage"),
  adminController.getPlayers,
);

// Chi tiết 1 Player cho Modal xem full hồ sơ
router.get(
  "/players/:playerId",
  verifyToken,
  requirePermission("user:manage"),
  adminController.getPlayerById,
);

// Khóa / Mở khóa Account của Player (body: { "status": "active" | "suspended" | "banned" })
router.patch(
  "/players/:playerId/status",
  verifyToken,
  requirePermission("user:manage"),
  adminController.updatePlayerStatus,
);

// Danh sách Team (read-only) kèm tổng số đội, sĩ số & Captain
// Query: ?search=&status=ACTIVE|DISBANDED&skillLevel=&isRecruiting=&page=&limit=
router.get(
  "/teams",
  verifyToken,
  requirePermission("team:manage"),
  adminController.getTeams,
);

export default router;
