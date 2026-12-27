// scripts/seedRbac.js
import "dotenv/config";

import mongoose from "mongoose";

import {
  ROLE_SCOPE,
  SYSTEM_ROLE_CODES,
  TEAM_ROLE_CODES,
} from "../constants/enums.js";
import Court from "../models/court.model.js";
import Permission from "../models/permission.model.js";
import Role from "../models/role.model.js";

const permissionsData = [
  // --- SYSTEM: PLAYER ---
  {
    code: "player:update_profile",
    description: "Cập nhật hồ sơ bóng rổ cá nhân",
    scope: ROLE_SCOPE.SYSTEM,
  },
  {
    code: "booking:create",
    description: "Đặt sân đơn thuần",
    scope: ROLE_SCOPE.SYSTEM,
  },
  {
    code: "match:create_pickup",
    description: "Tạo trận giao hữu cá nhân (Pickup Match)",
    scope: ROLE_SCOPE.SYSTEM,
  },
  {
    code: "match:join",
    description: "Tham gia trận đấu đang mở slot",
    scope: ROLE_SCOPE.SYSTEM,
  },
  {
    code: "match:review_player",
    description: "Đánh giá người chơi cùng trận sau khi kết thúc",
    scope: ROLE_SCOPE.SYSTEM,
  },
  {
    code: "team:create",
    description: "Tạo đội bóng mới",
    scope: ROLE_SCOPE.SYSTEM,
  },
  {
    code: "team:request_join",
    description: "Gửi yêu cầu xin gia nhập đội bóng",
    scope: ROLE_SCOPE.SYSTEM,
  },

  // --- SYSTEM: ADMIN ---
  {
    code: "user:manage",
    description: "Quản lý và khóa/mở khóa tài khoản người dùng",
    scope: ROLE_SCOPE.SYSTEM,
  },
  {
    code: "team:manage",
    description: "Quản lý danh sách đội bóng toàn hệ thống",
    scope: ROLE_SCOPE.SYSTEM,
  },
  {
    code: "court:manage",
    description: "Thêm, sửa, bảo trì và cập nhật giá sân bóng",
    scope: ROLE_SCOPE.SYSTEM,
  },
  {
    code: "booking:manage",
    description: "Quản lý và xử lý sự cố/hoàn tiền booking",
    scope: ROLE_SCOPE.SYSTEM,
  },
  {
    code: "match:cancel_force",
    description: "Hủy hoặc xóa trận đấu vi phạm/bất thường",
    scope: ROLE_SCOPE.SYSTEM,
  },
  {
    code: "dispute:resolve",
    description: "Xử lý khiếu nại và chốt kết quả trận tranh chấp",
    scope: ROLE_SCOPE.SYSTEM,
  },
  {
    code: "revenue:view",
    description: "Xem và đối soát doanh thu từ booking",
    scope: ROLE_SCOPE.SYSTEM,
  },
  {
    code: "stats:view_system",
    description: "Xem thống kê tổng quan hệ thống",
    scope: ROLE_SCOPE.SYSTEM,
  },

  // --- TEAM: CAPTAIN & MEMBER ---
  {
    code: "team:update",
    description: "Chỉnh sửa thông tin đội bóng",
    scope: ROLE_SCOPE.TEAM,
  },
  {
    code: "team:manage_members",
    description: "Quản lý và xóa thành viên khỏi đội",
    scope: ROLE_SCOPE.TEAM,
  },
  {
    code: "team:approve_request",
    description: "Duyệt hoặc từ chối yêu cầu xin vào đội",
    scope: ROLE_SCOPE.TEAM,
  },
  {
    code: "team:invite_player",
    description: "Mời người chơi tự do gia nhập đội",
    scope: ROLE_SCOPE.TEAM,
  },
  {
    code: "team:transfer_captain",
    description: "Chuyển quyền đội trưởng cho thành viên khác",
    scope: ROLE_SCOPE.TEAM,
  },
  {
    code: "team:disband",
    description: "Giải tán đội bóng",
    scope: ROLE_SCOPE.TEAM,
  },
  {
    code: "training:manage",
    description: "Tạo lịch tập nội bộ và mở slot tuyển người chơi thêm",
    scope: ROLE_SCOPE.TEAM,
  },
  {
    code: "match:create_team",
    description: "Giữ slot sân và tạo Team Match",
    scope: ROLE_SCOPE.TEAM,
  },
  {
    code: "match:cancel_team",
    description: "Hủy trận đấu của đội theo quy định",
    scope: ROLE_SCOPE.TEAM,
  },
  {
    code: "match:confirm_score",
    description: "Xác nhận kết quả win/lose và tỉ số sau trận",
    scope: ROLE_SCOPE.TEAM,
  },
  {
    code: "team:view_internal",
    description: "Xem thông tin và lịch sinh hoạt nội bộ của đội",
    scope: ROLE_SCOPE.TEAM,
  },
  {
    code: "training:vote",
    description: "Bình chọn điểm danh lịch tập nội bộ",
    scope: ROLE_SCOPE.TEAM,
  },
  {
    code: "team:leave",
    description: "Rời khỏi đội bóng hiện tại",
    scope: ROLE_SCOPE.TEAM,
  },
];

const rolesData = [
  {
    code: SYSTEM_ROLE_CODES.PLAYER,
    description: "Người chơi cá nhân mặc định khi đăng ký",
    scope: ROLE_SCOPE.SYSTEM,
    permissionCodes: [
      "player:update_profile",
      "booking:create",
      "match:create_pickup",
      "match:join",
      "match:review_player",
      "team:create",
      "team:request_join",
    ],
  },
  {
    code: SYSTEM_ROLE_CODES.ADMIN,
    description: "Quản trị viên toàn quyền hệ thống",
    scope: ROLE_SCOPE.SYSTEM,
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
    code: SYSTEM_ROLE_CODES.ORGANIZER,
    description: "Ban tổ chức giải đấu (dành cho giai đoạn mở rộng)",
    scope: ROLE_SCOPE.SYSTEM,
    permissionCodes: [],
  },
  {
    code: TEAM_ROLE_CODES.CAPTAIN,
    description: "Đội trưởng trong phạm vi một đội bóng",
    scope: ROLE_SCOPE.TEAM,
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
    code: TEAM_ROLE_CODES.MEMBER,
    description: "Thành viên thường trong phạm vi một đội bóng",
    scope: ROLE_SCOPE.TEAM,
    permissionCodes: ["team:view_internal", "training:vote", "team:leave"],
  },
];

const sampleCourtsData = [
  {
    name: "Sân Bóng Rổ Rạch Miễu - Sân 1 (5x5)",
    region: "SOUTH",
    address: {
      street: "1 Hoa Phượng",
      ward: "Phường 2",
      city: "Phú Nhuận",
      province: "TP.HCM",
    },
    images: [],
    environment: "INDOOR",
    courtType: "5x5",
    pricePerHour: 350000,
    operatingHours: {
      openTime: "06:00",
      closeTime: "22:00",
    },
    description: "Sàn gỗ chuẩn thi đấu, có máy lạnh và khán đài nhỏ.",
    status: "AVAILABLE",
  },
  {
    name: "Sân Bóng Rổ Bách Khoa - Sân A (5x5)",
    region: "NORTH",
    address: {
      street: "1 Đại Cồ Việt",
      ward: "Bách Khoa",
      city: "Hai Bà Trưng",
      province: "Hà Nội",
    },
    images: [],
    environment: "OUTDOOR",
    courtType: "5x5",
    pricePerHour: 220000,
    operatingHours: {
      openTime: "05:30",
      closeTime: "22:30",
    },
    description:
      "Mặt sân sơn silicon chống trượt, đèn chiếu sáng buổi tối tốt.",
    status: "AVAILABLE",
  },
  {
    name: "Sân Bóng Rổ Tiên Sơn - Sân 3x3",
    region: "CENTRAL",
    address: {
      street: "Phan Đăng Lưu",
      ward: "Hòa Cường Bắc",
      city: "Hải Châu",
      province: "Đà Nẵng",
    },
    images: [],
    environment: "OUTDOOR",
    courtType: "3x3",
    pricePerHour: 150000,
    operatingHours: {
      openTime: "06:00",
      closeTime: "21:30",
    },
    description: "Sân nửa sân 3x3 thoáng mát, gần khu vực để xe rộng rãi.",
    status: "AVAILABLE",
  },
];

const seedRbac = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Đã kết nối MongoDB, bắt đầu seed RBAC & dữ liệu sân mẫu...");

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

    // 3. Seed sân bóng mẫu (để test API tìm sân, lọc theo region, đặt sân)
    for (const court of sampleCourtsData) {
      await Court.findOneAndUpdate(
        { name: court.name },
        { $setOnInsert: court },
        { upsert: true, new: true, runValidators: true },
      );
    }
    console.log(`Đã seed ${sampleCourtsData.length} sân mẫu.`);
  } catch (error) {
    console.error("Seed thất bại:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log("Đã đóng kết nối MongoDB.");
  }
};

seedRbac();
