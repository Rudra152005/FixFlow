import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { useAuth } from './hooks/useAuth';
import ProtectedRoute, { getRoleHomePath } from './routes/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import StudentDashboardPage from './pages/StudentDashboardPage';
import IssuesListPage from './pages/IssuesListPage';
import ReportIssuePage from './pages/ReportIssuePage';
import IssueDetailPage from './pages/IssueDetailPage';
import TechnicianDashboardPage from './pages/TechnicianDashboardPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AdminIssuesPage from './pages/AdminIssuesPage';
import AdminUsersPage from './pages/AdminUsersPage';
import NotificationsPage from './pages/NotificationsPage';
import LoadingSpinner from './components/LoadingSpinner';

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <LoadingSpinner />
      </div>
    );
  }
  return <Navigate to={user ? getRoleHomePath(user.role) : '/login'} replace />;
}

function WithLayout({ children }) {
  return <DashboardLayout>{children}</DashboardLayout>;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <NotificationProvider>
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: '#EAE4DB',
                color: '#1C1C1C',
                border: '1px solid #D8CFC2',
              },
            }}
          />

          <Routes>
            <Route path="/" element={<HomeRedirect />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Shared authenticated routes */}
            <Route element={<ProtectedRoute allowedRoles={['student', 'technician', 'admin']} />}>
              <Route
                path="/issues"
                element={
                  <WithLayout>
                    <IssuesListPage />
                  </WithLayout>
                }
              />
              <Route
                path="/issues/:id"
                element={
                  <WithLayout>
                    <IssueDetailPage />
                  </WithLayout>
                }
              />
              <Route
                path="/notifications"
                element={
                  <WithLayout>
                    <NotificationsPage />
                  </WithLayout>
                }
              />
            </Route>

            {/* Student routes */}
            <Route element={<ProtectedRoute allowedRoles={['student']} />}>
              <Route
                path="/student"
                element={
                  <WithLayout>
                    <StudentDashboardPage />
                  </WithLayout>
                }
              />
              <Route
                path="/issues/new"
                element={
                  <WithLayout>
                    <ReportIssuePage />
                  </WithLayout>
                }
              />
            </Route>

            {/* Technician routes */}
            <Route element={<ProtectedRoute allowedRoles={['technician', 'admin']} />}>
              <Route
                path="/technician"
                element={
                  <WithLayout>
                    <TechnicianDashboardPage />
                  </WithLayout>
                }
              />
            </Route>

            {/* Admin routes */}
            <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
              <Route
                path="/admin"
                element={
                  <WithLayout>
                    <AdminDashboardPage />
                  </WithLayout>
                }
              />
              <Route
                path="/admin/issues"
                element={
                  <WithLayout>
                    <AdminIssuesPage />
                  </WithLayout>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <WithLayout>
                    <AdminUsersPage />
                  </WithLayout>
                }
              />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </NotificationProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
