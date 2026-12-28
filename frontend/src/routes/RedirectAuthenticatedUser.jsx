import { Navigate } from "react-router-dom";

import { useAuthStore } from "../features/auth/store/authStore";

const RedirectAuthenticatedUser = ({ children }) => {
  const { isAuthenticated, account } = useAuthStore();

  if (isAuthenticated && account?.status === "active") {
    // Giữ Admin ở khu vực quản trị nếu họ truy cập lại trang đăng nhập.
    const isSystemAdmin =
      account.roleId?.scope === "SYSTEM" && account.roleId?.code === "ADMIN";
    return <Navigate to={isSystemAdmin ? "/admin" : "/"} replace />;
  }

  return children;
};

export default RedirectAuthenticatedUser;
