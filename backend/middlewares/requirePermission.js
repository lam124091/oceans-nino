import { ROLE_SCOPE } from "../constants/enums.js";
import Account from "../models/account.model.js";

import "../models/role.model.js"; // Chỉ chạy file để tạo model không tạo biến
import "../models/permission.model.js";

// Check System RBAC quyền toàn hệ thống (scope: "SYSTEM") - admin - dung cho các phạm vi ngoài đội bóng (không dùng cho team RBAC)
// ví dụ POST /api/teams (team:create) hay POST /api/courts (court:manage).
export const requirePermission = (
  permissionCode,
  { optional = false, requestProperty } = {},
) => {
  const normalizedCode = permissionCode.trim().toLowerCase();

  return async (req, res, next) => {
    try {
      const accountId = req.accountId;
      if (!accountId) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized: missing account identity",
        });
      }

      // Query Account -> populate roleId -> populate tiếp permissions
      const account = await Account.findById(accountId).populate({
        path: "roleId",
        populate: {
          path: "permissions",
          select: "code scope",
        },
      });

      if (!account) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized: account not found",
        });
      }

      // Chặn tài khoản chưa kích hoạt (pending) hoặc đang bị khóa (suspended/banned)
      if (account.status !== "active") {
        return res.status(403).json({
          success: false,
          message: `Forbidden: account is ${account.status}`,
        });
      }

      // Kiểm tra roleId tồn tại và scope SYSTEM
      const role = account.roleId;
      if (!role || role.scope !== ROLE_SCOPE.SYSTEM) {
        if (optional) {
          req[requestProperty] = false;
          return next();
        }
        return res.status(403).json({
          success: false,
          message: "Forbidden: invalid system role",
        });
      }

      // Kiểm tra cả per tồn tại (tránh null nếu permission bị xóa) lẫn đúng scope SYSTEM
      const hasPermission = role.permissions?.some(
        (perm) =>
          perm &&
          perm.scope === ROLE_SCOPE.SYSTEM &&
          perm.code === normalizedCode,
      );

      if (!hasPermission) {
        if (optional) {
          req[requestProperty] = false;
          return next();
        }
        return res.status(403).json({
          success: false,
          message: `Forbidden: missing permission "${normalizedCode}"`,
        });
      }

      // Gắn sẵn lên req để controller sau tái sử dụng nếu cần
      req.account = account;
      req.role = role;
      if (optional) {
        req[requestProperty] = true;
      }

      return next();
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  };
};

export const optionalRequirePermission = (permissionCode, requestProperty) =>
  requirePermission(permissionCode, { optional: true, requestProperty });

export default requirePermission;
