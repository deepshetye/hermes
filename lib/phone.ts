export const PHONE_DIGIT_LEN = 10;

export function normalizeIndianPhone(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.length > PHONE_DIGIT_LEN && digits.startsWith("91")) {
    digits = digits.slice(2);
  }
  return digits.slice(0, PHONE_DIGIT_LEN);
}

export function formatIndianPhone(digits: string): string {
  const d = normalizeIndianPhone(digits);
  if (d.length !== PHONE_DIGIT_LEN) return d;
  return `${d.slice(0, 5)} ${d.slice(5)}`;
}
