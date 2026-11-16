import { useAuthStore } from '@/stores';

export const usePermission = (permission: string): boolean => {
  const permissions = useAuthStore((s) => s.permissions);
  if (!Array.isArray(permissions)) {
    return false;
  }
  return permissions.includes(permission);
};
