export const PRIMARY_TEST_ACCOUNT_EMAIL = 'test@ubc.ca';
export const SECONDARY_TEST_ACCOUNT_EMAIL = 'test2@ubc.ca';
export const TEST_ACCOUNT_EMAILS = [
  PRIMARY_TEST_ACCOUNT_EMAIL,
  SECONDARY_TEST_ACCOUNT_EMAIL,
] as const;
export const TEST_ACCOUNT_PASSWORD = 'Test-parth1!';
export const LEGACY_TEST_ACCOUNT_PASSWORD = 'test-parth';

export function normalizeAuthEmail(email: string | null | undefined) {
  return (email ?? '').trim().toLowerCase();
}

export function isShortcutTestAccountEmail(email: string | null | undefined) {
  const normalizedEmail = normalizeAuthEmail(email);
  return TEST_ACCOUNT_EMAILS.some((value) => value === normalizedEmail);
}

export function resolveShortcutTestPassword(
  email: string | null | undefined,
  password: string | null | undefined,
) {
  const normalizedPassword = (password ?? '').trim();

  if (!isShortcutTestAccountEmail(email)) {
    return password ?? '';
  }

  if (!normalizedPassword || normalizedPassword === LEGACY_TEST_ACCOUNT_PASSWORD) {
    return TEST_ACCOUNT_PASSWORD;
  }

  return password ?? '';
}

export function formatTestAccountHint() {
  return `${PRIMARY_TEST_ACCOUNT_EMAIL} or ${SECONDARY_TEST_ACCOUNT_EMAIL}`;
}
