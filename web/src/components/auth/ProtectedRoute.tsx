import { Navigate } from "react-router-dom";
import useSession from "../../hooks/useSession";
import type { ReactNode } from "react";

export default function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isLoading, isAuthenticated } = useSession();

  if (isLoading) {
    return <div className="route-pending" />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}
