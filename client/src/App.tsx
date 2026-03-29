import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { AppShell } from './components/layout/AppShell';

// Auth pages
import { Login } from './pages/auth/Login';
import { Signup } from './pages/auth/Signup';

// Admin pages
import { ManageUsers } from './pages/admin/ManageUsers';

// Employee pages
import { SubmitExpense } from './pages/employee/SubmitExpense';

// Manager pages
import { ApprovalQueue } from './pages/manager/ApprovalQueue';

// Placeholder components - will be created in subsequent modules
const AdminDashboard = () => (
  <AppShell>
    <div>
      <h1 className="text-2xl font-bold text-white mb-4">Admin Dashboard</h1>
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-6">
        <p className="text-slate-300">Welcome to Admin Dashboard! This will contain comprehensive analytics and management tools.</p>
      </div>
    </div>
  </AppShell>
);

const ApprovalRules = () => (
  <AppShell>
    <div>
      <h1 className="text-2xl font-bold text-white mb-4">Approval Rules</h1>
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-6">
        <p className="text-slate-300">Approval workflow configuration will be built here.</p>
      </div>
    </div>
  </AppShell>
);

const AllExpenses = () => (
  <AppShell>
    <div>
      <h1 className="text-2xl font-bold text-white mb-4">All Expenses</h1>
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-6">
        <p className="text-slate-300">Company-wide expense tracking will be built here.</p>
      </div>
    </div>
  </AppShell>
);

const EmployeeExpenses = () => (
  <AppShell>
    <div>
      <h1 className="text-2xl font-bold text-white mb-4">My Expenses</h1>
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-6">
        <p className="text-slate-300">Personal expense tracking will be built here.</p>
      </div>
    </div>
  </AppShell>
);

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
                <Navigate to={`/${user?.role?.toLowerCase()}/dashboard`} replace />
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
                <AdminDashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/admin/users" 
            element={
              <ProtectedRoute roles={["ADMIN"]}>
                <ManageUsers />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/admin/rules" 
            element={
              <ProtectedRoute roles={["ADMIN"]}>
                <ApprovalRules />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/admin/expenses" 
            element={
              <ProtectedRoute roles={["ADMIN"]}>
                <AllExpenses />
              </ProtectedRoute>
            } 
          />
          
          {/* Manager Routes */}
          <Route 
            path="/manager/queue" 
            element={
              <ProtectedRoute roles={["MANAGER", "ADMIN"]}>
                <ApprovalQueue />
              </ProtectedRoute>
            } 
          />
          
          {/* Employee Routes */}
          <Route 
            path="/employee/submit" 
            element={
              <ProtectedRoute roles={["EMPLOYEE", "MANAGER", "ADMIN"]}>
                <SubmitExpense />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/employee/expenses" 
            element={
              <ProtectedRoute roles={["EMPLOYEE", "MANAGER", "ADMIN"]}>
                <EmployeeExpenses />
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