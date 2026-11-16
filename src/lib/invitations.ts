import { accountTokenFromFragment, isAccountToken } from './accountTokens.ts';

export const isInvitationCode = isAccountToken;

export const invitationCodeFromFragment = (fragment: string): string => accountTokenFromFragment(fragment, 'invite');

export const invitationLink = (origin: string, token: string): string => {
  const url = new URL('/register', origin);
  url.hash = new URLSearchParams({ invite: token }).toString();
  return url.toString();
};

export const canonicalEmail = (email: string) => email.trim().toLowerCase();
