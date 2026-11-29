import { Navigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.js";

// Gate for signed-in routes. Renders nothing while auth is restoring:
// redirecting then would bounce signed-in users on every refresh. See
// docs/NOTES.md#n157.
function ProtectedRoute({ children }) {
  const { session, loading } = useAuth();

  // Still restoring: commit to nothing. Not a redirect, not the page.
  if (loading) return null;

  // replace, so Back from /login doesn't loop through /dashboard.
  if (!session) return <Navigate to="/login" replace />;

  // Settled, and there is a session.
  return children;
}

export default ProtectedRoute;
