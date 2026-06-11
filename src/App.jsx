import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Toaster from './components/Toaster';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';

// /login, but if already authenticated send the user to the dashboard.
function LoginRoute() {
  const { token, loading } = useAuth();
  if (loading) {
    return (
      <div className="uv-loading">
        <div className="uv-spinner" />
      </div>
    );
  }
  if (token) return <Navigate to="/" replace />;
  return <Login />;
}

export default function App() {
  return (
    <div className="uv-app">
      <Routes>
        <Route path="/login" element={<LoginRoute />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster />
    </div>
  );
}
