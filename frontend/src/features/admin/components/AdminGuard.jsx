import { Navigate, Outlet } from "react-router-dom";

import LoadingSpinner from "../../../components/LoadingSpinner.jsx";
import { useAuthStore } from "../../auth/store/authStore.js";

const AdminGuard = () => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isCheckingAuth = useAuthStore((state) => state.isCheckingAuth);
  const account = useAuthStore((state) => state.account);

  if (isCheckingAuth) {
    return <LoadingSpinner />;
  }

  if (!isAuthenticated || account?.status !== "active") {
    return <Navigate to="/log-in" replace />;
  }

  // Chỉ role thuộc scope hệ thống mới được vào khu vực quản trị.
  if (
    account.roleId?.scope !== "SYSTEM" ||
    account.roleId?.code !== "ADMIN"
  ) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

export default AdminGuard;
