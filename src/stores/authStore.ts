import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { jwtDecode } from 'jwt-decode';
import { queryClient } from '@/lib/queryClient';
import type { User, AuthTokenPayload, PermissionsResponse } from '@/types';

const apiBaseUrl = import.meta.env.VITE_API_URL || '/api/v1';

const fetchPermissions = async (token: string): Promise<string[]> => {
  const response = await fetch(`${apiBaseUrl}/me/permissions`, {
    signal: AbortSignal.timeout(12000),
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (response.status === 401) {
    throw new Error('unauthorized');
  }
  if (!response.ok) {
    throw new Error('failed to fetch permissions');
  }
  const data: PermissionsResponse = await response.json();
  return data.permissions;
};

const buildUserFromToken = (token: string, existingUser: User | null): User | null => {
  if (existingUser) {
    return existingUser;
  }

  try {
    const decoded = jwtDecode<AuthTokenPayload>(token);
    return {
      id: decoded.user_id,
      organizationId: decoded.org_id,
      fullName: '',
      email: '',
      createdAt: new Date().toISOString(),
    };
  } catch {
    return null;
  }
};

interface AuthState {
  sessionId: string;
  token: string | null;
  user: User | null;
  permissions: string[];
  isAuthenticated: boolean;
  isLoading: boolean;
  bootstrapError: string | null;
  retryBootstrap: () => Promise<void>;
  
  // Actions
  setAuth: (token: string, user: User, permissions: string[]) => void;
  logout: () => void;
  setLoading: (loading: boolean) => void;
  isTokenExpired: () => boolean;
  hasPermission: (permission: string) => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      sessionId: crypto.randomUUID(),
      token: null,
      user: null,
      permissions: [],
      isAuthenticated: false,
      isLoading: true,
      bootstrapError: null,

      setAuth: (token, user, permissions) => {
        const changed = token !== get().token;
        if (changed) queryClient.clear();
        set({
          sessionId: changed ? `${user.organizationId}:${user.id}:${crypto.randomUUID()}` : get().sessionId,
          token,
          user,
          permissions,
          isAuthenticated: true,
          isLoading: false,
          bootstrapError: null,
        });
      },

      logout: () => {
        queryClient.clear();
        set({
          sessionId: crypto.randomUUID(),
          token: null,
          user: null,
          permissions: [],
          isAuthenticated: false,
          isLoading: false,
          bootstrapError: null,
        });
      },

      retryBootstrap: async () => {
        const { token, user: storedUser, sessionId } = get();
        if (!token || get().isTokenExpired()) {
          get().logout();
          return;
        }
        const user = buildUserFromToken(token, storedUser);
        if (!user) { get().logout(); return; }
        const isCurrent = () => get().token === token && get().sessionId === sessionId;
        set({ isLoading: true, bootstrapError: null });
        try {
          const permissions = await fetchPermissions(token);
          if (isCurrent()) get().setAuth(token, user, permissions);
        } catch (error) {
          if (!isCurrent()) return;
          if (error instanceof Error && error.message === 'unauthorized') {
            get().logout();
          } else {
            set({ isLoading: false, bootstrapError: 'Could not verify your session. Check your connection and try again.' });
          }
        }
      },

      setLoading: (loading) => {
        set({ isLoading: loading });
      },

      isTokenExpired: () => {
        const token = get().token;
        if (!token) return true;
        
        try {
          const decoded = jwtDecode<AuthTokenPayload>(token);
          const expMs = decoded.exp ? decoded.exp * 1000 : NaN;
          if (!Number.isFinite(expMs)) return true;
          // Add 10 second buffer
          return expMs < Date.now() + 10000;
        } catch {
          return true;
        }
      },

      hasPermission: (permission) => {
        const permissions = get().permissions;
        if (!Array.isArray(permissions)) {
          return false;
        }
        return permissions.includes(permission);
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        permissions: state.permissions,
        isAuthenticated: state.isAuthenticated,
      }),
      onRehydrateStorage: () => (state, error) => {
        if (error || !state) {
          queueMicrotask(() => useAuthStore.getState().logout());
          return;
        }
        if (!state.token) { state.setLoading(false); return; }
        void state.retryBootstrap();
      },
    }
  )
);
