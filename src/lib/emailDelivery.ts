import type { InvitationEmailStatus } from '../types/admin.ts';

export const invitationEmailLabels: Record<InvitationEmailStatus, string> = {
  queued: 'Queued',
  sent: 'Sent',
  failed: 'Failed',
  not_sent: 'Not sent',
};

export const invitationEmailDescriptions: Record<InvitationEmailStatus, string> = {
  queued: 'Waiting to send. Temporary delivery failures are retried automatically.',
  sent: 'Accepted by the email provider. This does not confirm inbox delivery.',
  failed: 'Email could not be sent. Share the invitation link or contact your administrator before creating another invitation.',
  not_sent: 'No email was sent. Legacy invitations require manual sharing; accepted or revoked invitations do not need delivery.',
};

export const invitationEmailPollInterval = (statuses: InvitationEmailStatus[], failed: boolean, httpStatus?: number): number | false => {
  if (!statuses.includes('queued') || httpStatus === 401 || httpStatus === 403 || httpStatus === 404) return false;
  return failed ? 30000 : 5000;
};
