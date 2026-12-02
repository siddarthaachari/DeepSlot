import NotificationsPage from './pages/NotificationsPage';
import DeepSlotAI from "./components/DeepSlotAI";
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Layout from './components/Layout';

// Pages
import VerifyDocuments from './pages/VerifyDocuments';
import DocumentCenter from './pages/DocumentCenter';
import StaffLogin from './pages/StaffLogin';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import CitizenDashboard from './pages/CitizenDashboard';
import BookAppointmentPage from './pages/BookAppointmentPage';
import PaymentPage from './pages/PaymentPage';
import AppointmentDetailsPage from './pages/AppointmentDetailsPage';
import AppointmentsPage from './pages/AppointmentsPage';
import QRScanner from './pages/QRScanner';
import OfficerDashboard from './pages/OfficerDashboard';
import AdminDashboard from './pages/AdminDashboard';
import AdminOfficesPage from './pages/admin/AdminOfficesPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminSlotsPage from './pages/admin/AdminSlotsPage';

function ProtectedRoute({ children, allowedRoles }: { children: React.ReactNode; allowedRoles?: string[] }) {
  const { profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center gradient-bg-subtle">
        <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!profile) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(profile.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Layout>{children}</Layout>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center gradient-bg-subtle">
        <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (profile) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

function DashboardRouter() {
  const { profile } = useAuth();

  if (!profile) return null;

  switch (profile.role) {
    case 'admin':
      return <AdminDashboard />;
    case 'officer':
      return <OfficerDashboard />;
    default:
      return <CitizenDashboard />;
  }
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}

<Route path="/" element={<LandingPage />} />

<Route
  path="/staff-login"
  element={
    <PublicRoute>
      <StaffLogin />
    </PublicRoute>
  }
/>

<Route
  path="/login"
  element={
    <PublicRoute>
      <LoginPage />
    </PublicRoute>
  }
/>
      <Route
        path="/register"
        element={
          <PublicRoute>
            <RegisterPage />
          </PublicRoute>
        }
      />

      {/* Protected Routes */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardRouter />
          </ProtectedRoute>
        }
      />
      <Route
        path="/book"
        element={
          <ProtectedRoute allowedRoles={['citizen']}>
            <BookAppointmentPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/payment/:appointmentId"
        element={
          <ProtectedRoute allowedRoles={['citizen']}>
            <PaymentPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/appointments"
        element={
          <ProtectedRoute>
            <AppointmentsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/appointment/:id"
        element={
          <ProtectedRoute>
            <AppointmentDetailsPage />
          </ProtectedRoute>
        }
      />
      
      <Route
  path="/notifications"
  element={
    <ProtectedRoute>
      <NotificationsPage />
    </ProtectedRoute>
  }
/>
      <Route
  path="/verify"
  element={
    <ProtectedRoute allowedRoles={['officer']}>
      <VerifyDocuments />
    </ProtectedRoute>
  }
/>

      <Route
        path="/qr-scanner"
        element={
          <ProtectedRoute allowedRoles={['officer']}>
            <QRScanner />
          </ProtectedRoute>
       }
      />

      {/* Admin Routes */}
      <Route
        path="/admin/offices"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminOfficesPage />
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
        path="/admin/officers"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <div className="card p-12 text-center">
              <h2 className="text-xl font-semibold mb-2">Officer Management</h2>
              <p className="text-secondary-500">Officer management coming soon</p>
            </div>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/slots"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminSlotsPage />
          </ProtectedRoute>
        }
      />
     <Route
  path="/documents/:appointmentId"
  element={
    <ProtectedRoute>
      <DocumentCenter />
    </ProtectedRoute>
  }
/>
      <Route
        path="/admin/reports"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <div className="card p-12 text-center">
              <h2 className="text-xl font-semibold mb-2">Reports & Analytics</h2>
              <p className="text-secondary-500">Reports coming soon</p>
            </div>
          </ProtectedRoute>
        }
      />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
function AppContent() {
  const { profile } = useAuth();

  const showAI = profile?.role === "citizen";

  return (
    <>
      <AppRoutes />

          {/* Developer Footer */}
      <footer className="py-4 text-center text-sm text-secondary-500 border-t border-secondary-200">
        <p>
          Developed by{" "}
          <strong className="text-primary-600">
            Devdevelopers
          </strong>
        </p>
      </footer>

      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: "var(--toast-bg, #fff)",
            color: "var(--toast-color, #1f2937)",
            borderRadius: "12px",
            boxShadow: "0 10px 25px -5px rgba(0,0,0,0.1)",
          },
        }}
      />

      {showAI && <DeepSlotAI />}
    </>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </Router>
  );
}

export default App;