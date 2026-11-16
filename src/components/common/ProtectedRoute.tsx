import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/stores';
import { PageLoading, Button } from '@/components/ui';
import * as React from "react";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredPermission?: string;
}

export const ProtectedRoute = ({
  children,
  requiredPermission,
}: ProtectedRouteProps) => {
  const { isAuthenticated, isLoading, permissions, isTokenExpired, bootstrapError, retryBootstrap, logout } = useAuthStore();
  const resolvedPermissions = Array.isArray(permissions) ? permissions : [];
  const location = useLocation();

  if (isLoading) {
    return <PageLoading />;
  }

  if (bootstrapError) {
    return <main className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-md space-y-4" role="alert">
        <h1 className="text-xl font-semibold">Unable to load your session</h1>
        <p>{bootstrapError}</p>
        <div className="flex gap-3"><Button onClick={() => void retryBootstrap()}>Retry</Button><Button variant="outline" onClick={logout}>Sign out</Button></div>
      </div>
    </main>;
  }

  if (!isAuthenticated || isTokenExpired()) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requiredPermission && !resolvedPermissions.includes(requiredPermission)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <>{children}</>;
};
