import { Navigate } from "react-router-dom";

import { useAuthStore } from "../features/auth/store/authStore";

const RedirectAuthenticatedUser = ({ children }) => {
  const { isAuthenticated, account } = useAuthStore();

  if (isAuthenticated && account?.status === "active") {
    return <Navigate to="/" replace />;
  }

  return children;
};

export default RedirectAuthenticatedUser;
