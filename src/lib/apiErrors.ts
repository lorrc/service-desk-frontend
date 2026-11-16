import { isAxiosError } from 'axios';
import type { ApiError } from '@/types';

export const apiErrorMessage = (error: unknown, fallback: string): string => {
  if (!isAxiosError<ApiError>(error)) return fallback;
  const data = error.response?.data;
  const fieldMessage = Object.values(data?.fields ?? {}).flat().find((message) => typeof message === 'string');
  return fieldMessage || data?.error || fallback;
};
