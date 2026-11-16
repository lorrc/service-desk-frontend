import { useCallback, useEffect, useRef, useState } from 'react';
import { authApi } from '@/api';
import { useAuthStore } from '@/stores';
import { apiErrorMessage } from '@/lib/apiErrors';
import { isInvitationCode } from '@/lib/invitations';
import type { InvitationPreview } from '@/types';

export const useInvitationPreview = () => {
  const request = useRef<AbortController | null>(null);
  const [preview, setPreview] = useState<{ token: string; data: InvitationPreview } | null>(null);
  const [isLoading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  const check = useCallback(async (input: string) => {
    request.current?.abort();
    setPreview(null);
    setError(null);
    const token = input.trim();
    if (!isInvitationCode(token)) {
      setLoading(false);
      setError('Enter the complete invitation code provided by your administrator.');
      return;
    }
    const sessionId = useAuthStore.getState().sessionId;
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    const current = () => request.current === controller && !controller.signal.aborted && useAuthStore.getState().sessionId === sessionId;
    try {
      const response = await authApi.previewInvitation(token, AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]));
      if (current()) setPreview({ token, data: response.data });
    } catch (failure) {
      if (current()) setError(apiErrorMessage(failure, 'Could not check this invitation. Please try again.'));
    } finally {
      if (current()) setLoading(false);
    }
  }, []);

  return { preview, isLoading, error, check };
};
