import { Navigate, Outlet, useLocation } from "react-router-dom";
import { currentRole, homeFor, isAuthenticated, type Role } from "./session";

/**
 * Requires a signed-in user whose role is in `allow` (default: owner only).
 * A shared (friend) session that reaches an owner page is sent to the Shared
 * Drive. This only hides pages: the server is what actually refuses the data.
 */
export function ProtectedRoute({ allow = ["owner"] }: { readonly allow?: readonly Role[] }) {
  const location = useLocation();
  const role = currentRole();
  if (!isAuthenticated() || !role) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (!allow.includes(role)) return <Navigate to={homeFor(role)} replace />;
  return <Outlet />;
}
