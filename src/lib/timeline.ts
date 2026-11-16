import type { Comment, TicketEvent } from '@/types';

export type TimelineEntry = { key: string; kind: 'comment'; createdAt: string; eventId?: number; comment: Comment } | { key: string; kind: 'event'; createdAt: string; eventId: number; event: TicketEvent };
export const buildTimeline = (events: TicketEvent[], comments: Comment[]): TimelineEntry[] => {
  const entries = new Map<string, TimelineEntry>();
  for (const event of events) {
    if (event.type === 'COMMENT_ADDED') {
      const comment = { ...event.payload, author: event.actor ?? event.payload.author };
      const key = `comment:${comment.id}`;
      entries.set(key, { key, kind: 'comment', createdAt: event.createdAt, eventId: event.id, comment });
    } else {
      const key = `event:${event.id}`;
      entries.set(key, { key, kind: 'event', createdAt: event.createdAt, eventId: event.id, event });
    }
  }
  // The comments endpoint also supplies comments predating the event log.
  for (const comment of comments) {
    const key = `comment:${comment.id}`;
    const existing = entries.get(key);
    entries.set(key, { key, kind: 'comment', createdAt: existing?.createdAt ?? comment.createdAt, eventId: existing?.eventId, comment });
  }
  return [...entries.values()].sort((left, right) => Date.parse(left.createdAt) - Date.parse(right.createdAt) || (left.eventId ?? 0) - (right.eventId ?? 0) || left.key.localeCompare(right.key, undefined, { numeric: true }));
};
