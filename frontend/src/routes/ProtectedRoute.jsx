import { Navigate } from "react-router-dom";

import { useAuthStore } from "../features/auth/store/authStore";

// protect routes that require authentication (chặn người chưa login/chưa xác thực email truy cập vào các trang cần login)
// Ví dụ ở trang home, nếu xóa Cookie (xóa vé xác thực) thì sẽ bị redirect về trang login
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, account } = useAuthStore();

  if (!isAuthenticated) {
    return <Navigate to="/log-in" replace />;
  }

  if (account?.status === "pending") {
    return <Navigate to="/verify-email" replace />;
  }

  if (account?.status !== "active") {
    return <Navigate to="/log-in" replace />;
  }

  return children;
};

export default ProtectedRoute;
