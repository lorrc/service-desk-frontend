export const passwordRequirementsHelp = 'Use at least 8 characters with uppercase, lowercase and a number.';

// Match the API's UTF-8 length and Unicode character-category checks.
export const passwordValidationError = (password: string): string | undefined => {
  const length = new TextEncoder().encode(password).length;
  if (length < 8) return 'Use a longer password (at least 8 characters).';
  if (length > 72) return 'This password is too long. Use a shorter password.';
  if (!/\p{Lu}/u.test(password)) return 'Include at least one uppercase letter.';
  if (!/\p{Ll}/u.test(password)) return 'Include at least one lowercase letter.';
  if (!/\p{N}/u.test(password)) return 'Include at least one number.';
  return undefined;
};
