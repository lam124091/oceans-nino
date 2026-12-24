import { Route, Routes } from "react-router-dom";

import DashboardPage from "../features/auth/pages/DashboardPage";
import EmailVerificationPage from "../features/auth/pages/EmailVerificationPage";
import LogInPage from "../features/auth/pages/LogInPage";
import SignUpPage from "../features/auth/pages/SignUpPage";
import AuthLayout from "../layouts/AuthLayout";
import ProtectedRoute from "./ProtectedRoute";
import RedirectAuthenticatedUser from "./RedirectAuthenticatedUser";

const AppRoutes = () => {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AuthLayout>
              <DashboardPage />
            </AuthLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/verify-email"
        element={
          <RedirectAuthenticatedUser>
            <AuthLayout>
              <EmailVerificationPage />
            </AuthLayout>
          </RedirectAuthenticatedUser>
        }
      />

      <Route
        path="/sign-up"
        element={
          <RedirectAuthenticatedUser>
            <AuthLayout>
              <SignUpPage />
            </AuthLayout>
          </RedirectAuthenticatedUser>
        }
      />

      <Route
        path="/log-in"
        element={
          <RedirectAuthenticatedUser>
            <AuthLayout>
              <LogInPage />
            </AuthLayout>
          </RedirectAuthenticatedUser>
        }
      />
    </Routes>
  );
};

export default AppRoutes;
