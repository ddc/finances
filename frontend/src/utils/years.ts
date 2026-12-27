const FIRST_YEAR = 2010;

export function yearOptions(): number[] {
  const currentYear = new Date().getFullYear();
  return Array.from({ length: currentYear - FIRST_YEAR + 1 }, (_, i) => currentYear - i);
}
