// Mirrors backend src/utils/phone.js: Vietnamese mobiles stored as 0xxxxxxxxx.
export function normalizePhone(value) {
  let digits = String(value ?? "").replace(/[\s.\-()]/g, "");
  if (digits.startsWith("+84")) digits = `0${digits.slice(3)}`;
  else if (digits.startsWith("84") && digits.length === 11) digits = `0${digits.slice(2)}`;
  return /^0[35789]\d{8}$/.test(digits) ? digits : null;
}
