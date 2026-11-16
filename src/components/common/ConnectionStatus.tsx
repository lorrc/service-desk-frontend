import { clsx } from 'clsx';
import type { ConnectionStatus as Status } from '@/hooks/useTicketEvents';
export const ConnectionStatus = ({ status, showLabel = false }: { status: Status; showLabel?: boolean }) => {
  const labels = { connected: 'Updates connected', connecting: 'Checking for updates…', disconnected: 'Updates paused while offline or in the background', error: 'Updates unavailable. Retrying…', unavailable: 'Updates stopped. Reload this page to check your access.' };
  return <div role="status" aria-live="polite" className="flex items-center gap-2 text-sm text-[var(--ui-muted)]">
    <span aria-hidden="true" className={clsx('h-2 w-2 rounded-full shrink-0', status === 'connected' ? 'bg-emerald-600' : status === 'error' || status === 'unavailable' ? 'bg-[var(--ui-danger)]' : 'bg-[var(--ui-warning)]')} />
    <span className={status === 'connected' && !showLabel ? 'sr-only' : undefined}>{labels[status]}</span>
  </div>;
};
