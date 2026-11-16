import type { ReactNode } from 'react';
import { useAuthStore } from '@/stores';

interface CanProps {
  permission: string;
  children: ReactNode;
  fallback?: ReactNode;
}

export const Can = ({ permission, children, fallback = null }: CanProps) => {
  const permissions = useAuthStore((s) => s.permissions);
  const resolvedPermissions = Array.isArray(permissions) ? permissions : [];

  if (!resolvedPermissions.includes(permission)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
};

// Check multiple permissions
interface CanAnyProps {
  permissions: string[];
  children: ReactNode;
  fallback?: ReactNode;
}

export const CanAny = ({ permissions: required, children, fallback = null }: CanAnyProps) => {
  const permissions = useAuthStore((s) => s.permissions);
  const resolvedPermissions = Array.isArray(permissions) ? permissions : [];
  const hasAny = required.some((p) => resolvedPermissions.includes(p));

  if (!hasAny) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
};

export const CanAll = ({ permissions: required, children, fallback = null }: CanAnyProps) => {
  const permissions = useAuthStore((s) => s.permissions);
  const resolvedPermissions = Array.isArray(permissions) ? permissions : [];
  const hasAll = required.every((p) => resolvedPermissions.includes(p));

  if (!hasAll) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
};
