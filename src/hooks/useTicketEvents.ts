import { useEffect, useRef, useState } from 'react';
import { isAxiosError } from 'axios';
import { useQueryClient } from '@tanstack/react-query';
import { ticketsApi } from '@/api';
import { useAuthStore } from '@/stores';
import { commentKeys, ticketKeys } from '@/lib/queryKeys';
import type { TicketEvent } from '@/types';

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'error' | 'unavailable';
interface UseTicketEventsOptions { ticketId?: number; onEvent?: (event: TicketEvent) => void; pollIntervalMs?: number; batchSize?: number }
export const useTicketEvents = ({ ticketId, onEvent, pollIntervalMs = 5000, batchSize = 100 }: UseTicketEventsOptions = {}) => {
  const token = useAuthStore((state) => state.token);
  const sessionId = useAuthStore((state) => state.sessionId);
  const queryClient = useQueryClient();
  const onEventRef = useRef(onEvent);
  const [status, setStatus] = useState<ConnectionStatus>('disconnected');
  useEffect(() => { onEventRef.current = onEvent; }, [onEvent]);

  useEffect(() => {
    if (!ticketId || !Number.isSafeInteger(ticketId) || ticketId < 1 || !token) return;
    const id = ticketId;
    let cursor: number | undefined;
    let disposed = false;
    let terminal = false;
    let running = false;
    let failures = 0;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    let controller: AbortController | undefined;
    const current = () => !disposed && useAuthStore.getState().sessionId === sessionId;
    const visible = () => document.visibilityState !== 'hidden' && navigator.onLine;
    const limit = Number.isFinite(batchSize) ? Math.max(1, Math.min(200, Math.floor(batchSize))) : 100;
    const interval = Number.isFinite(pollIntervalMs) ? Math.max(1000, pollIntervalMs) : 5000;
    const schedule = (delay: number) => { if (current() && !terminal && visible()) timeout = setTimeout(() => void poll(), delay); };
    const poll = async () => {
      if (!current() || terminal || running || !visible()) return;
      running = true;
      controller = new AbortController();
      let delay = interval;
      try {
        if (cursor === undefined) {
          setStatus('connecting');
          const response = await ticketsApi.listEvents(id, { direction: 'backward', limit: 1 }, controller.signal);
          if (!current()) return;
          cursor = response.data.data[0]?.id ?? 0;
          // Establish a watermark without announcing historical events as new updates.
          void queryClient.invalidateQueries({ queryKey: ticketKeys.events(sessionId, id) });
          void queryClient.invalidateQueries({ queryKey: ticketKeys.detail(sessionId, id) });
          void queryClient.invalidateQueries({ queryKey: commentKeys.list(sessionId, id) });
          void queryClient.invalidateQueries({ queryKey: ticketKeys.lists(sessionId) });
          void queryClient.invalidateQueries({ queryKey: ticketKeys.counts(sessionId) });
        } else {
          const response = await ticketsApi.listEvents(id, { after: cursor, limit }, controller.signal);
          if (!current()) return;
          const events = response.data.data;
          if (events.length > 0) {
            for (const event of events) onEventRef.current?.(event);
            void queryClient.invalidateQueries({ queryKey: ticketKeys.events(sessionId, id) });
            if (events.some((event) => event.type === 'COMMENT_ADDED')) void queryClient.invalidateQueries({ queryKey: commentKeys.list(sessionId, id) });
            if (events.some((event) => event.type !== 'COMMENT_ADDED')) {
              void queryClient.invalidateQueries({ queryKey: ticketKeys.detail(sessionId, id) });
              void queryClient.invalidateQueries({ queryKey: ticketKeys.lists(sessionId) });
              void queryClient.invalidateQueries({ queryKey: ticketKeys.counts(sessionId) });
            }
            const next = response.data.nextCursor ?? events[events.length - 1].id;
            if (next > cursor && response.data.hasMore) delay = 0;
            cursor = Math.max(cursor, next);
          }
        }
        failures = 0;
        setStatus('connected');
      } catch (error) {
        if (!current()) return;
        if (controller.signal.aborted) return;
        const code = isAxiosError(error) ? error.response?.status : undefined;
        terminal = code === 401 || code === 403 || code === 404;
        setStatus(terminal ? 'unavailable' : 'error');
        failures += 1;
        delay = Math.min(60000, interval * 2 ** Math.min(failures, 5)) + Math.floor(Math.random() * 1000);
      } finally {
        running = false;
        if (current()) schedule(delay);
      }
    };
    const availabilityChanged = () => {
      clearTimeout(timeout);
      if (!visible()) { controller?.abort(); setStatus('disconnected'); }
      else if (!running) void poll();
    };
    document.addEventListener('visibilitychange', availabilityChanged);
    window.addEventListener('online', availabilityChanged);
    window.addEventListener('offline', availabilityChanged);
    if (visible()) void poll();
    return () => {
      disposed = true; controller?.abort(); clearTimeout(timeout);
      document.removeEventListener('visibilitychange', availabilityChanged);
      window.removeEventListener('online', availabilityChanged);
      window.removeEventListener('offline', availabilityChanged);
    };
  }, [ticketId, token, sessionId, pollIntervalMs, batchSize, queryClient]);
  return { status };
};
