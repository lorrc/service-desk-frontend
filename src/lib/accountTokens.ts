export const isAccountToken = (value: string): boolean => /^[A-Za-z0-9_-]{43}$/.test(value.trim());

export const accountTokenFromFragment = (fragment: string, key: 'invite' | 'token'): string =>
  fragment.startsWith('#') ? new URLSearchParams(fragment.slice(1)).get(key)?.trim() ?? '' : '';
