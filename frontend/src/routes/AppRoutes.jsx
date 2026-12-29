import { Navigate, Route, Routes } from "react-router-dom";

import AdminBookingsPage from "../features/admin/bookings/pages/AdminBookingsPage.jsx";
import AdminGuard from "../features/admin/components/AdminGuard.jsx";
import AdminCourtsPage from "../features/admin/courts/pages/AdminCourtsPage.jsx";
import AdminLayout from "../features/admin/layouts/AdminLayout.jsx";
import AdminDashboardPage from "../features/admin/pages/AdminDashboardPage.jsx";
import AdminPlaceholderPage from "../features/admin/pages/AdminPlaceholderPage.jsx";
// import DashboardPage from "../features/auth/pages/DashboardPage";
import EmailVerificationPage from "../features/auth/pages/EmailVerificationPage";
import ForgotPasswordPage from "../features/auth/pages/ForgotPasswordPage";
import LogInPage from "../features/auth/pages/LogInPage";
import ResetPasswordPage from "../features/auth/pages/ResetPasswordPage";
import SignUpPage from "../features/auth/pages/SignUpPage";
import CheckoutPage from "../features/bookings/pages/CheckoutPage";
import MyBookingsPage from "../features/bookings/pages/MyBookingsPage";
import CourtDetailPage from "../features/courts/pages/CourtDetailPage";
import HomePage from "../features/home/pages/HomePage";
import TeamDetailPage from "../features/teams/pages/TeamDetailPage";
import TeamsListPage from "../features/teams/pages/TeamsListPage";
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

      <Route element={<AdminGuard />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboardPage />} />
          <Route path="courts" element={<AdminCourtsPage />} />
          <Route
            path="promotions"
            element={
              <AdminPlaceholderPage
                title="Quản lý khuyến mãi"
                description="Tạo và quản lý mã khuyến mãi."
                endpoint="GET /api/promotions"
                iconKey="promotions"
              />
            }
          />
          <Route path="bookings/:bookingId" element={<AdminBookingsPage />} />
          <Route path="bookings" element={<AdminBookingsPage />} />
          <Route
            path="players"
            element={
              <AdminPlaceholderPage
                title="Quản lý người chơi"
                description="Tra cứu hồ sơ và trạng thái tài khoản người chơi."
                endpoint="GET /api/admin/players"
                iconKey="players"
              />
            }
          />
          <Route
            path="teams"
            element={
              <AdminPlaceholderPage
                title="Quản lý đội bóng"
                description="Theo dõi danh sách đội bóng và thành viên."
                endpoint="GET /api/admin/teams"
                iconKey="teams"
              />
            }
          />
          <Route
            path="matches"
            element={
              <AdminPlaceholderPage
                title="Quản lý trận đấu"
                description="Theo dõi kết quả và các trận cần xử lý."
                endpoint="GET /api/matches"
                iconKey="matches"
              />
            }
          />
        </Route>
      </Route>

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

      <Route path="/courts/:id" element={<CourtDetailPage />} />

      <Route
        path="/checkout"
        element={
          <ProtectedRoute>
            <CheckoutPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/my-bookings"
        element={
          <ProtectedRoute>
            <MyBookingsPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/bookings"
        element={<Navigate to="/my-bookings" replace />}
      />

      <Route path="/teams" element={<TeamsListPage />} />
      <Route path="/teams/:teamId" element={<TeamDetailPage />} />
    </Routes>
  );
};

export default AppRoutes;
