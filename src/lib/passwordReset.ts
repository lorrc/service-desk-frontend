import { accountTokenFromFragment } from './accountTokens.ts';

export const passwordResetRequestedMessage = 'If an active account exists for that email, a password reset link will be sent.';

export const passwordResetTokenFromFragment = (fragment: string): string => accountTokenFromFragment(fragment, 'token');
