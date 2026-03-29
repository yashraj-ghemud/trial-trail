import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { AppShell } from './components/layout/AppShell';

// Auth pages
import { Login } from './pages/auth/Login';
import { Signup } from './pages/auth/Signup';

// Admin pages
import { ManageUsers } from './pages/admin/ManageUsers';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { CompanyExpenses } from './pages/admin/CompanyExpenses';
import { ApprovalRules } from './pages/admin/ApprovalRules';
import { Reports } from './pages/admin/Reports';

// Employee pages
import { SubmitExpense } from './pages/employee/SubmitExpense';
import { ExpenseHistory } from './pages/employee/ExpenseHistory';

// Manager pages
import { ApprovalQueue } from './pages/manager/ApprovalQueue';

const Unauthorized = () => (
  <div className="min-h-screen bg-slate-950 text-slate-50 flex items-center justify-center">
    <div className="text-center">
      <h1 className="text-4xl font-bold mb-4">Access Denied</h1>
      <p className="text-slate-400 mb-8">You don't have permission to access this page.</p>
      <button
        onClick={() => window.history.back()}
        className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
      >
        Go Back
      </button>
    </div>
  </div>
);

function App() {
  const { isAuthenticated, user, initFromStorage } = useAuthStore();

  const getHomeRoute = () => {
    if (!user?.role) return '/login';

    if (user.role === 'ADMIN') return '/admin/dashboard';
    if (user.role === 'MANAGER') return '/manager/queue';

    return '/employee/expenses';
  };

  // Initialize auth state from storage on app load
  useEffect(() => {
    initFromStorage();
  }, [initFromStorage]);

  // Show loading while checking authentication
  if (!isAuthenticated && localStorage.getItem('rembish_token')) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500 mx-auto mb-4"></div>
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <div className="min-h-screen bg-slate-950 text-slate-50">
        <Routes>
          {/* Public routes */}
          <Route
            path="/"
            element={
              isAuthenticated ? (
                <Navigate to={getHomeRoute()} replace />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          {/* Admin Routes */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute roles={["ADMIN"]}>
                <AppShell>
                  <AdminDashboard />
                </AppShell>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute roles={["ADMIN"]}>
                <AppShell>
                  <ManageUsers />
                </AppShell>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/rules"
            element={
              <ProtectedRoute roles={["ADMIN"]}>
                <AppShell>
                  <ApprovalRules />
                </AppShell>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/expenses"
            element={
              <ProtectedRoute roles={["ADMIN"]}>
                <AppShell>
                  <CompanyExpenses />
                </AppShell>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/reports"
            element={
              <ProtectedRoute roles={["ADMIN"]}>
                <AppShell>
                  <Reports />
                </AppShell>
              </ProtectedRoute>
            }
          />

          {/* Manager Routes */}
          <Route
            path="/manager/queue"
            element={
              <ProtectedRoute roles={["MANAGER", "ADMIN"]}>
                <AppShell>
                  <ApprovalQueue />
                </AppShell>
              </ProtectedRoute>
            }
          />

          {/* Employee Routes */}
          <Route
            path="/employee/submit"
            element={
              <ProtectedRoute roles={["EMPLOYEE", "MANAGER", "ADMIN"]}>
                <AppShell>
                  <SubmitExpense />
                </AppShell>
              </ProtectedRoute>
            }
          />
          <Route
            path="/employee/expenses"
            element={
              <ProtectedRoute roles={["EMPLOYEE", "MANAGER", "ADMIN"]}>
                <AppShell>
                  <ExpenseHistory />
                </AppShell>
              </ProtectedRoute>
            }
          />

          {/* Unauthorized page */}
          <Route path="/unauthorized" element={<Unauthorized />} />

          {/* Catch all route - redirect to login */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;