const DYNAMIC_COLORS = [
  "#56A64B", "#E0B400", "#3274D9", "#FF780A", "#E02F44",
  "#A352CC", "#37872D", "#1F60C4", "#705DA0", "#C4162A",
];

export const CURRENCY_ORDER = ["USD", "EUR", "GBP", "CAD", "AUD"];

const CURRENCY_COLORS: Record<string, string> = {
  USD: "#8b5cf6",
  EUR: "#6366f1",
  GBP: "#3b82f6",
  CAD: "#f97316",
  AUD: "#f59e0b",
};

export function currencyColor(code: string): string {
  return CURRENCY_COLORS[code] || "#94a3b8";
}

export function sortByCurrencyOrder<T extends { code: string }>(list: T[]): T[] {
  return [...list].sort((a, b) => {
    const ai = CURRENCY_ORDER.indexOf(a.code);
    const bi = CURRENCY_ORDER.indexOf(b.code);
    return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
  });
}

export { DYNAMIC_COLORS };
