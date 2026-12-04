// A phone number as "+" and digits, the form Clerk keeps and texts to. The
// spaces, dashes and brackets people type between the digits are dropped.
export function phoneDigits(value: string) {
  return value.replace(/[^\d+]/g, "");
}

// The country code and 8 to 15 digits in all, which is what a code can be
// texted to anywhere.
export function isFullPhone(value: string) {
  return /^\+\d{8,15}$/.test(phoneDigits(value));
}
