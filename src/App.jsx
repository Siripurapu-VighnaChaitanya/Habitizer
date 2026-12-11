import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppNavProvider } from './context/AppNavContext';
import Navbar from './components/Navbar';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import ProfilePage from './pages/ProfilePage';

function ProtectedShell() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="app-loader-screen">
        <div className="app-loader-ring" />
        <span className="app-loader-text">Loading Habitizer...</span>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="cockpit-page">
      <div className="cockpit-grid-bg" />
      <div className="cockpit-orb-1" />
      <div className="cockpit-orb-2" />

      <div className="cockpit-container">
        <Navbar />
        <div key={location.pathname} className="route-stage">
          <Outlet />
        </div>
      </div>
    </div>
  );
}

function PublicRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="app-loader-screen">
        <div className="app-loader-ring" />
        <span className="app-loader-text">Loading Habitizer...</span>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

function AuthCallbackRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="app-loader-screen">
        <div className="app-loader-ring" />
        <span className="app-loader-text">Completing Sign In...</span>
      </div>
    );
  }

  return <Navigate to={user ? '/dashboard' : '/login'} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppNavProvider>
        <BrowserRouter>
          <Routes>
            <Route
              path="/login"
              element={
                <PublicRoute>
                  <div className="route-stage">
                    <LoginPage />
                  </div>
                </PublicRoute>
              }
            />
            <Route path="/auth/callback" element={<AuthCallbackRoute />} />
            <Route element={<ProtectedShell />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/profile" element={<ProfilePage />} />
            </Route>
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </AppNavProvider>
    </AuthProvider>
  );
}
