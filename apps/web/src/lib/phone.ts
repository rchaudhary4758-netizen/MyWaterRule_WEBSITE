export const INDIAN_LOCAL_MOBILE_PATTERN = /^[6-9]\d{9}$/;

/**
 * Strips non-digits and optional leading `+91` / `91` / `0` prefix when users paste a full number.
 */
export function normalizeIndianLocalDigits(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return digits.slice(0, 10);
}

export function formatIndianPhoneE164(localDigits: string): string {
  return `+91${normalizeIndianLocalDigits(localDigits)}`;
}

export function getIndianPhoneValidationError(localDigits: string): string | null {
  const digits = normalizeIndianLocalDigits(localDigits);
  if (digits.length === 0) {
    return 'Mobile number is required.';
  }
  if (!/^[6-9]/.test(digits)) {
    return 'Indian mobile numbers must start with 6, 7, 8, or 9.';
  }
  if (digits.length < 10) {
    return `Enter all 10 digits (${digits.length}/10 entered).`;
  }
  return null;
}
