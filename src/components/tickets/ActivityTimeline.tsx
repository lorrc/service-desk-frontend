import { useInfiniteQuery } from '@tanstack/react-query';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ticketsApi } from '@/api';
import { Avatar, Badge, Button } from '@/components/ui';
import { useAuthStore } from '@/stores';
import { ticketKeys } from '@/lib/queryKeys';
import { buildTimeline } from '@/lib/timeline';
import { STATUS_LABELS, type Comment, type TicketEvent } from '@/types';
import { formatRelativeTime } from '@/utils';

type ActivityFilter = 'all' | 'comments' | 'history';
const EventDescription = ({ event }: { event: TicketEvent }) => {
  if (event.type === 'TICKET_CREATED') return <>created this ticket</>;
  if (event.type === 'STATUS_UPDATED') return <>changed status to <Badge>{STATUS_LABELS[event.payload.status] ?? event.payload.status}</Badge></>;
  if (event.type === 'TICKET_ASSIGNED') return event.assignee ? <>assigned this ticket to <strong>{event.assignee.fullName || event.assignee.email}</strong></> : <>updated the ticket assignment</>;
  return <>added a comment</>;
};

export const ActivityTimeline = ({ ticketId, comments, commentsLoading, commentsError, retryComments }: { ticketId: number; comments: Comment[]; commentsLoading: boolean; commentsError: boolean; retryComments: () => void }) => {
  const sessionId = useAuthStore((state) => state.sessionId);
  const [filter, setFilter] = useState<ActivityFilter>('all');
  const container = useRef<HTMLDivElement>(null);
  const scrollAnchor = useRef<{ element: HTMLElement; height: number; top: number } | null>(null);
  const history = useInfiniteQuery({
    queryKey: ticketKeys.events(sessionId, ticketId),
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) => ticketsApi.listEvents(ticketId, { direction: 'backward', before: pageParam > 0 ? pageParam : undefined, limit: 50 }, signal).then((response) => response.data),
    getNextPageParam: (lastPage) => lastPage.hasMore ? lastPage.nextCursor : undefined,
    retry: false,
  });
  const events = useMemo(() => history.data?.pages.flatMap((page) => page.data) ?? [], [history.data]);
  const entries = useMemo(() => buildTimeline(events, comments), [events, comments]);
  useLayoutEffect(() => {
    const anchor = scrollAnchor.current;
    if (anchor && !history.isFetchingNextPage) {
      anchor.element.scrollTop = anchor.top + anchor.element.scrollHeight - anchor.height;
      scrollAnchor.current = null;
    }
  }, [entries, history.isFetchingNextPage]);
  const older = () => {
    const main = container.current?.closest('main');
    if (main) scrollAnchor.current = { element: main, height: main.scrollHeight, top: main.scrollTop };
    void history.fetchNextPage();
  };
  const filters: { key: ActivityFilter; label: string }[] = [{ key: 'all', label: 'All Activity' }, { key: 'comments', label: 'Comments Only' }, { key: 'history', label: 'History Only' }];
  const visibleEntries = entries.filter((entry) => filter === 'all' || (filter === 'comments' ? entry.kind === 'comment' : entry.kind === 'event'));
  return <div ref={container} className="space-y-4">
    <div className="flex flex-wrap gap-2" aria-label="Activity filters">{filters.map((item) => <Button key={item.key} size="sm" variant={filter === item.key ? 'primary' : 'outline'} aria-pressed={filter === item.key} onClick={() => setFilter(item.key)}>{item.label}</Button>)}</div>
    {history.hasNextPage && filter !== 'comments' && <Button variant="outline" size="sm" isLoading={history.isFetchingNextPage} onClick={older}>Load older history</Button>}
    {history.isError && filter !== 'comments' && <div role="alert">Could not load ticket history. <Button variant="outline" size="sm" onClick={() => void history.refetch()}>Retry history</Button></div>}
    {commentsError && filter !== 'history' && <div role="alert">Could not load comments. <Button variant="outline" size="sm" onClick={retryComments}>Retry comments</Button></div>}
    {(history.isLoading || commentsLoading) && <p role="status">Loading activity…</p>}
    <ol aria-label="Ticket activity" className="space-y-4">
      {visibleEntries.map((entry) => <li key={entry.key} className="flex gap-3">
        {entry.kind === 'comment' ? <><Avatar name={entry.comment.author?.fullName || entry.comment.author?.email || 'Unknown user'} size="sm" /><div className="min-w-0 flex-1 rounded-lg border border-[var(--ui-border)] p-3">
          <div className="flex flex-wrap items-center gap-2"><strong>{entry.comment.author?.fullName || entry.comment.author?.email || 'Unknown user'}</strong><time dateTime={entry.createdAt} title={new Date(entry.createdAt).toLocaleString()} className="text-xs text-[var(--ui-muted)]">{formatRelativeTime(entry.createdAt)}</time>{entry.comment.id.startsWith('temp-') && <span role="status" className="text-xs">Sending…</span>}</div>
          <p className="mt-2 whitespace-pre-wrap break-words">{entry.comment.body}</p>
        </div></> : <><span aria-hidden="true" className="w-8 text-center text-[var(--ui-muted)]">•</span><div className="min-w-0 text-sm text-[var(--ui-muted)]"><strong>{entry.event.actor?.fullName || entry.event.actor?.email || 'A user'}</strong> <EventDescription event={entry.event} /><time className="ml-2 text-xs" dateTime={entry.createdAt} title={new Date(entry.createdAt).toLocaleString()}>{formatRelativeTime(entry.createdAt)}</time></div></>}
      </li>)}
    </ol>
    {!history.isLoading && !commentsLoading && visibleEntries.length === 0 && <p className="text-[var(--ui-muted)]">No activity to show.</p>}
  </div>;
};
