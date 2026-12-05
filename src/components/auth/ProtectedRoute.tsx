import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import type { UserRole } from '@/types/domain';

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
  children: ReactNode;
}

export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { user, profile, loading, sessionExpired } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-subtle px-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-forest-700 border-t-transparent" />
          <p className="text-xs font-medium text-neutral-500">Verifying session…</p>
        </div>
      </div>
    );
  }

  if (!user || !profile) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search, sessionExpired }}
      />
    );
  }

  const mustChange =
    Boolean(profile.mustChangePassword) || user.user_metadata?.must_change_password === true;

  if (mustChange && location.pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />;
  }

  if (!allowedRoles.includes(profile.role)) {
    return <Navigate to="/unauthorized" replace state={{ attemptedPath: location.pathname }} />;
  }

  return <>{children}</>;
}
