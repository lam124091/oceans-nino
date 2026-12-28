import express from "express";

import * as matchController from "../controllers/matchController.js";
import * as matchRequestController from "../controllers/matchRequestController.js";
import * as practiceController from "../controllers/practiceController.js";
import * as teamController from "../controllers/teamController.js";
import * as teamRequestController from "../controllers/teamRequestController.js";
import { requirePermission } from "../middlewares/requirePermission.js";
import requireTeamPermission from "../middlewares/requireTeamPermission.js";
import verifyToken from "../middlewares/verifyToken.js";

const router = express.Router();

// PUBLIC
router.get("/", teamController.getTeams);
router.get("/:teamId", teamController.getTeamById);
router.get("/:teamId/members", teamController.getTeamMembers);

// PLAYER (System RBAC)
router.post(
  "/",
  verifyToken,
  requirePermission("team:create"),
  teamController.createTeam,
);

// TEAM CAPTAIN (Team-scoped RBAC)
router.patch(
  "/:teamId",
  verifyToken,
  requireTeamPermission("team:update"),
  teamController.updateTeam,
);

router.delete(
  "/:teamId/members/:playerId",
  verifyToken,
  requireTeamPermission("team:manage_members"),
  teamController.removeMember,
);

router.patch(
  "/:teamId/transfer-captain",
  verifyToken,
  requireTeamPermission("team:transfer_captain"),
  teamController.transferCaptain,
);

router.delete(
  "/:teamId",
  verifyToken,
  requireTeamPermission("team:disband"),
  teamController.disbandTeam,
);

// TEAM MEMBER (Team-scoped RBAC)
router.post(
  "/:teamId/leave",
  verifyToken,
  requireTeamPermission("team:leave"),
  teamController.leaveTeam,
);

// --- TEAM REQUESTS / INVITATIONS ---
// Player gửi đơn xin vào đội
router.post(
  "/:teamId/requests",
  verifyToken,
  requirePermission("team:request_join"),
  teamRequestController.createJoinRequest,
);

// Captain xem danh sách đơn xin vào / lời mời của đội (?type=&status=)
router.get(
  "/:teamId/requests",
  verifyToken,
  requireTeamPermission("team:approve_request"),
  teamRequestController.getTeamRequests,
);

// Captain mời player tự do vào đội
router.post(
  "/:teamId/invitations",
  verifyToken,
  requireTeamPermission("team:invite_player"),
  teamRequestController.invitePlayer,
);

// --- PRACTICES (LỊCH TẬP CỦA ĐỘI) ---
// Tạo buổi tập (chỉ thành viên có quyền training:manage)
router.post(
  "/:teamId/practices",
  verifyToken,
  requireTeamPermission("training:manage"),
  practiceController.createPractice,
);

// Danh sách lịch tập của đội (tab Schedule)
router.get("/:teamId/practices", practiceController.getTeamPractices);

// --- MATCH REQUESTS (KÈO ĐẤU CỦA ĐỘI) ---
router.post(
  "/:teamId/match-requests",
  verifyToken,
  requireTeamPermission("match:create_team"),
  matchRequestController.createMatchRequest,
);

router.get(
  "/:teamId/match-requests",
  verifyToken,
  requireTeamPermission("team:view_internal"),
  matchRequestController.getTeamMatchRequests,
);

// --- MATCHES (LỊCH ĐẤU & LỊCH SỬ TRẬN CỦA ĐỘI) ---
router.get("/:teamId/matches", matchController.getTeamMatches);

export default router;
