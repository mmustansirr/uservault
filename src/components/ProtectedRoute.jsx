import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Gates authenticated routes. While the initial /auth/me check runs we show a
// spinner; with no token we redirect to /login.
export default function ProtectedRoute({ children }) {
  const { token, loading } = useAuth();

  if (loading) {
    return (
      <div className="uv-loading">
        <div className="uv-spinner" />
      </div>
    );
  }

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
