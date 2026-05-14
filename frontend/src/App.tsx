import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { Layout, ProtectedRoute } from './components';
import { LoginPage } from './features/auth/LoginPage';
import {
  DashboardPage,
  AttendancePage,
  EmployeesPage,
  AttendanceMonitorPage,
  DepartmentsPage,
} from './pages';
import { UserRole } from './lib/api';

function UnauthorizedPage() {
  return (
    <div className="error-page">
      <h1>403</h1>
      <p>You don't have permission to access this page.</p>
      <a href="/dashboard">Go to Dashboard</a>
    </div>
  );
}

function NotFoundPage() {
  return (
    <div className="error-page">
      <h1>404</h1>
      <p>Page not found.</p>
      <a href="/dashboard">Go to Dashboard</a>
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        {/* Protected routes */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="attendance" element={<AttendancePage />} />

          {/* HR/Admin only routes */}
          <Route
            path="employees"
            element={
              <ProtectedRoute roles={[UserRole.HR, UserRole.ADMIN]}>
                <EmployeesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="attendance-monitor"
            element={
              <ProtectedRoute roles={[UserRole.HR, UserRole.ADMIN]}>
                <AttendanceMonitorPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="departments"
            element={
              <ProtectedRoute roles={[UserRole.HR, UserRole.ADMIN]}>
                <DepartmentsPage />
              </ProtectedRoute>
            }
          />
        </Route>

        {/* Catch all */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AuthProvider>
  );
}