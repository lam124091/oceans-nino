import { Route, Routes } from "react-router-dom";

// import DashboardPage from "../features/auth/pages/DashboardPage";
import EmailVerificationPage from "../features/auth/pages/EmailVerificationPage";
import ForgotPasswordPage from "../features/auth/pages/ForgotPasswordPage";
import LogInPage from "../features/auth/pages/LogInPage";
import ResetPasswordPage from "../features/auth/pages/ResetPasswordPage";
import SignUpPage from "../features/auth/pages/SignUpPage";
import HomePage from "../features/home/pages/HomePage";
import AuthLayout from "../layouts/AuthLayout";
import ProtectedRoute from "./ProtectedRoute";
import RedirectAuthenticatedUser from "./RedirectAuthenticatedUser";

const AppRoutes = () => {
  return (
    <Routes>
      {/* <Route
        path="/temp"
        element={
          <ProtectedRoute>
            <AuthLayout>
              <DashboardPage />
            </AuthLayout>
          </ProtectedRoute>
        }
      /> */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <HomePage />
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

      <Route
        path="/forgot-password"
        element={
          <AuthLayout>
            <ForgotPasswordPage />
          </AuthLayout>
        }
      />

      <Route
        path="/reset-password/:token"
        element={
          <AuthLayout>
            <ResetPasswordPage />
          </AuthLayout>
        }
      />
    </Routes>
  );
};

export default AppRoutes;
