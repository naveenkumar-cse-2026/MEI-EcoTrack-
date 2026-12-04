import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { ADMIN_NAV, AdminDashboardPage } from '@/pages/AdminDashboardPage';
import { CampusMapPage } from '@/pages/CampusMapPage';
import { ChangePasswordPage } from '@/pages/ChangePasswordPage';
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage';
import { LandingPage } from '@/pages/LandingPage';
import { LoginPage } from '@/pages/LoginPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { NotificationsPage } from '@/pages/NotificationsPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { RegisterPage } from '@/pages/RegisterPage';
import { ReportDetailsPage } from '@/pages/ReportDetailsPage';
import { ResetPasswordPage } from '@/pages/ResetPasswordPage';
import { STAFF_NAV, StaffDashboardPage } from '@/pages/StaffDashboardPage';
import { STUDENT_NAV, StudentDashboardPage } from '@/pages/StudentDashboardPage';
import { UnauthorizedPage } from '@/pages/UnauthorizedPage';
import { AdminAnalyticsPage } from '@/pages/admin/AdminAnalyticsPage';
import { AdminReportsPage } from '@/pages/admin/AdminReportsPage';
import { AdminUsersPage } from '@/pages/admin/AdminUsersPage';
import { CampusSettingsPage } from '@/pages/admin/CampusSettingsPage';
import { StaffTasksPage } from '@/pages/staff/StaffTasksPage';
import { MyReportsPage } from '@/pages/student/MyReportsPage';
import { ReportWastePage } from '@/pages/student/ReportWastePage';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/auth" element={<Navigate to="/login" replace />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route
          path="/change-password"
          element={
            <ProtectedRoute allowedRoles={['student', 'staff', 'admin']}>
              <ChangePasswordPage />
            </ProtectedRoute>
          }
        />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        {/* Student Protected Routes */}
        <Route path="/student" element={<Navigate to="/student/dashboard" replace />} />
        <Route
          path="/student/dashboard"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <StudentDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/report"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <ReportWastePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/my-reports"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <MyReportsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/reports/:id"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <ReportDetailsPage
                role="student"
                navItems={STUDENT_NAV}
                backTo="/student/my-reports"
              />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/map"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <CampusMapPage role="student" navItems={STUDENT_NAV} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/notifications"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <NotificationsPage role="student" navItems={STUDENT_NAV} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/profile"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <ProfilePage navItems={STUDENT_NAV} />
            </ProtectedRoute>
          }
        />

        {/* Cleaning Staff Protected Routes */}
        <Route path="/staff" element={<Navigate to="/staff/dashboard" replace />} />
        <Route
          path="/staff/dashboard"
          element={
            <ProtectedRoute allowedRoles={['staff']}>
              <StaffDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/tasks"
          element={
            <ProtectedRoute allowedRoles={['staff']}>
              <StaffTasksPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/reports/:id"
          element={
            <ProtectedRoute allowedRoles={['staff']}>
              <ReportDetailsPage role="staff" navItems={STAFF_NAV} backTo="/staff/tasks" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/map"
          element={
            <ProtectedRoute allowedRoles={['staff']}>
              <CampusMapPage role="staff" navItems={STAFF_NAV} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/notifications"
          element={
            <ProtectedRoute allowedRoles={['staff']}>
              <NotificationsPage role="staff" navItems={STAFF_NAV} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/profile"
          element={
            <ProtectedRoute allowedRoles={['staff']}>
              <ProfilePage navItems={STAFF_NAV} />
            </ProtectedRoute>
          }
        />

        {/* Admin Protected Routes */}
        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/reports"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminReportsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/reports/:id"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <ReportDetailsPage role="admin" navItems={ADMIN_NAV} backTo="/admin/reports" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/map"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <CampusMapPage role="admin" navItems={ADMIN_NAV} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/analytics"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminAnalyticsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/users"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminUsersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/settings"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <CampusSettingsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/notifications"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <NotificationsPage role="admin" navItems={ADMIN_NAV} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/profile"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <ProfilePage navItems={ADMIN_NAV} />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
