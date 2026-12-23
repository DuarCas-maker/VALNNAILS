export function nationalPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits.length === 12 && digits.startsWith("57") ? digits.slice(2) : digits;
}
export function colombianPhone(value: string) {
  if (value.trim().startsWith("+") && !value.trim().startsWith("+57")) return null;
  const national = nationalPhone(value);
  return /^\d{10}$/.test(national) ? "+57" + national : null;
}
