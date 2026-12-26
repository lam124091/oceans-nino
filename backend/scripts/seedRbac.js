// scripts/seedRbac.js
import "dotenv/config";

import mongoose from "mongoose";

import Permission from "../models/permission.model.js";
import Role from "../models/role.model.js";

const permissionsData = [
  // --- SYSTEM: PLAYER ---
  {
    code: "player:update_profile",
    description: "Cập nhật hồ sơ bóng rổ cá nhân",
    scope: "SYSTEM",
  },
  // {
  //   code: "court:view",
  //   description: "Xem danh sách và chi tiết sân bóng",
  //   scope: "SYSTEM",
  // },
  {
    code: "booking:create",
    description: "Đặt sân đơn thuần",
    scope: "SYSTEM",
  },
  {
    code: "match:create_pickup",
    description: "Tạo trận giao hữu cá nhân (Pickup Match)",
    scope: "SYSTEM",
  },
  {
    code: "match:join",
    description: "Tham gia trận đấu đang mở slot",
    scope: "SYSTEM",
  },
  {
    code: "match:review_player",
    description: "Đánh giá người chơi cùng trận sau khi kết thúc",
    scope: "SYSTEM",
  },
  {
    code: "team:create",
    description: "Tạo đội bóng mới",
    scope: "SYSTEM",
  },
  {
    code: "team:request_join",
    description: "Gửi yêu cầu xin gia nhập đội bóng",
    scope: "SYSTEM",
  },

  // --- SYSTEM: ADMIN ---
  {
    code: "user:manage",
    description: "Quản lý và khóa/mở khóa tài khoản người dùng",
    scope: "SYSTEM",
  },
  {
    code: "team:manage",
    description: "Quản lý danh sách đội bóng toàn hệ thống",
    scope: "SYSTEM",
  },
  {
    code: "court:manage",
    description: "Thêm, sửa, bảo trì và cập nhật giá sân bóng",
    scope: "SYSTEM",
  },
  {
    code: "booking:manage",
    description: "Quản lý và xử lý sự cố/hoàn tiền booking",
    scope: "SYSTEM",
  },
  {
    code: "match:cancel_force",
    description: "Hủy hoặc xóa trận đấu vi phạm/bất thường",
    scope: "SYSTEM",
  },
  {
    code: "dispute:resolve",
    description: "Xử lý khiếu nại và chốt kết quả trận tranh chấp",
    scope: "SYSTEM",
  },
  {
    code: "revenue:view",
    description: "Xem và đối soát doanh thu từ booking",
    scope: "SYSTEM",
  },
  {
    code: "stats:view_system",
    description: "Xem thống kê tổng quan hệ thống",
    scope: "SYSTEM",
  },

  // --- TEAM: CAPTAIN & MEMBER ---
  {
    code: "team:update",
    description: "Chỉnh sửa thông tin đội bóng",
    scope: "TEAM",
  },
  {
    code: "team:manage_members",
    description: "Quản lý và xóa thành viên khỏi đội",
    scope: "TEAM",
  },
  {
    code: "team:approve_request",
    description: "Duyệt hoặc từ chối yêu cầu xin vào đội",
    scope: "TEAM",
  },
  {
    code: "team:invite_player",
    description: "Mời người chơi tự do gia nhập đội",
    scope: "TEAM",
  },
  {
    code: "team:transfer_captain",
    description: "Chuyển quyền đội trưởng cho thành viên khác",
    scope: "TEAM",
  },
  {
    code: "team:disband",
    description: "Giải tán đội bóng",
    scope: "TEAM",
  },
  {
    code: "training:manage",
    description: "Tạo lịch tập nội bộ và mở slot tuyển người chơi thêm",
    scope: "TEAM",
  },
  {
    code: "match:create_team",
    description: "Giữ slot sân và tạo Team Match",
    scope: "TEAM",
  },
  {
    code: "match:cancel_team",
    description: "Hủy trận đấu của đội theo quy định",
    scope: "TEAM",
  },
  {
    code: "match:confirm_score",
    description: "Xác nhận kết quả win/lose và tỉ số sau trận",
    scope: "TEAM",
  },
  {
    code: "team:view_internal",
    description: "Xem thông tin và lịch sinh hoạt nội bộ của đội",
    scope: "TEAM",
  },
  {
    code: "training:vote",
    description: "Bình chọn điểm danh lịch tập nội bộ",
    scope: "TEAM",
  },
  {
    code: "team:leave",
    description: "Rời khỏi đội bóng hiện tại",
    scope: "TEAM",
  },
];

const rolesData = [
  {
    code: "PLAYER",
    description: "Người chơi cá nhân mặc định khi đăng ký",
    scope: "SYSTEM",
    permissionCodes: [
      "player:update_profile",
      // "court:view",
      "booking:create",
      "match:create_pickup",
      "match:join",
      "match:review_player",
      "team:create",
      "team:request_join",
    ],
  },
  {
    code: "ADMIN",
    description: "Quản trị viên toàn quyền hệ thống",
    scope: "SYSTEM",
    permissionCodes: [
      "user:manage",
      "team:manage",
      "court:manage",
      "booking:manage",
      "match:cancel_force",
      "dispute:resolve",
      "revenue:view",
      "stats:view_system",
    ],
  },
  {
    code: "ORGANIZER",
    description: "Ban tổ chức giải đấu (dành cho giai đoạn mở rộng)",
    scope: "SYSTEM",
    permissionCodes: [],
  },
  {
    code: "TEAM_CAPTAIN",
    description: "Đội trưởng trong phạm vi một đội bóng",
    scope: "TEAM",
    permissionCodes: [
      "team:update",
      "team:manage_members",
      "team:approve_request",
      "team:invite_player",
      "team:transfer_captain",
      "team:disband",
      "training:manage",
      "match:create_team",
      "match:cancel_team",
      "match:confirm_score",
      "team:view_internal",
      "training:vote",
    ],
  },
  {
    code: "TEAM_MEMBER",
    description: "Thành viên thường trong phạm vi một đội bóng",
    scope: "TEAM",
    permissionCodes: ["team:view_internal", "training:vote", "team:leave"],
  },
];

const seedRbac = async () => {
  try {
    // Đổi tên biến môi trường nếu file .env của bạn đặt khác MONGO_URI
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Đã kết nối MongoDB, bắt đầu seed RBAC...");

    // 1. Seed Permissions và lưu map code -> { _id, scope }
    const permissionMap = new Map();
    for (const item of permissionsData) {
      const doc = await Permission.findOneAndUpdate(
        { code: item.code },
        { $set: item },
        { upsert: true, new: true, runValidators: true },
      );
      permissionMap.set(doc.code, { _id: doc._id, scope: doc.scope });
    }
    console.log(`Đã seed ${permissionMap.size} permissions.`);

    // 2. Seed Roles kèm kiểm tra khớp scope
    for (const role of rolesData) {
      const permIds = role.permissionCodes.map((permCode) => {
        const perm = permissionMap.get(permCode);
        if (!perm) {
          throw new Error(`Không tìm thấy permission: "${permCode}"`);
        }
        if (perm.scope !== role.scope) {
          throw new Error(
            `Lệch scope: permission "${permCode}" (${perm.scope}) không thể gán cho role "${role.code}" (${role.scope})`,
          );
        }
        return perm._id;
      });

      await Role.findOneAndUpdate(
        { code: role.code },
        {
          $set: {
            code: role.code,
            description: role.description,
            scope: role.scope,
            permissions: permIds,
          },
        },
        { upsert: true, new: true, runValidators: true },
      );
    }
    console.log(`Đã seed ${rolesData.length} roles.`);
  } catch (error) {
    console.error("Seed RBAC thất bại:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log("Đã đóng kết nối MongoDB.");
  }
};

seedRbac();
