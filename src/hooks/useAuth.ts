import { useMutation } from '@tanstack/react-query';
import { useNavigate, useLocation } from 'react-router-dom';
import { authApi, meApi } from '@/api';
import { useAuthStore } from '@/stores';
import type { LoginRequest, RegisterRequest, AuthResponse } from '@/types';

const completeLogin = async (response: AuthResponse) => {
  const permissions = await meApi.permissions(response.token);
  return { ...response, permissions: permissions.data.permissions };
};

const returnPath = (state: unknown): string => {
  if (typeof state !== 'object' || state === null || !('from' in state)) return '/';
  const from = state.from;
  if (typeof from !== 'object' || from === null || !('pathname' in from)) return '/';
  return typeof from.pathname === 'string' && from.pathname.startsWith('/') && !from.pathname.startsWith('//')
    ? from.pathname : '/';
};

export const useLogin = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const sessionId = useAuthStore((s) => s.sessionId);
  return useMutation({
    mutationFn: async (data: LoginRequest) => completeLogin((await authApi.login(data)).data),
    onMutate: () => ({ sessionId }),
    onSuccess: (response, _variables, context) => {
      if (useAuthStore.getState().sessionId !== context.sessionId) return;
      useAuthStore.getState().setAuth(response.token, response.user, response.permissions);
      navigate(returnPath(location.state), { replace: true });
    },
  });
};

export const useRegister = () => {
  const navigate = useNavigate();
  const sessionId = useAuthStore((s) => s.sessionId);
  return useMutation({
    mutationFn: async (data: RegisterRequest) => (await authApi.register(data)).data,
    onMutate: () => ({ sessionId }),
    onSuccess: (response, variables, context) => {
      if (useAuthStore.getState().sessionId !== context.sessionId) return;
      useAuthStore.getState().setAuth(response.token, response.user, []);
      void useAuthStore.getState().retryBootstrap();
      navigate(variables.organizationName ? '/admin/users' : '/', { replace: true });
    },
  });
};

export const useLogout = () => {
  const navigate = useNavigate();
  return () => {
    useAuthStore.getState().logout();
    navigate('/login', { replace: true });
  };
};
