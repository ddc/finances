import type { CompanyOption } from "../types";

type TranslateFn = (key: string) => string;

export function translateLabel(t: TranslateFn, prefix: string, code: string, fallback: string): string {
  const key = prefix + code;
  const translated = t(key);
  return translated === key ? fallback : translated;
}

export function companyName(t: TranslateFn, company: CompanyOption): string {
  return translateLabel(t, "deposits.companies.", company.code, company.label);
}

export function companyNames(t: TranslateFn, companies: CompanyOption[], ids: string[], fallback: string): string {
  const names = companies.filter((company) => ids.includes(company.id)).map((company) => companyName(t, company));
  return names.length === ids.length ? names.join(" + ") : fallback;
}

export function translateDefaultLabel(t: TranslateFn, languages: TranslateFn[], prefix: string, code: string, label: string): string {
  return languages.some((language) => language(prefix + code) === label) ? t(prefix + code) : label;
}

export function buildFilterParams(filters: Record<string, string>): Record<string, string> {
  const params: Record<string, string> = {};
  for (const [k, v] of Object.entries(filters)) {
    if (v) params[k] = v;
  }
  return params;
}

export function sortOptionsOtherLast<T>(
  items: readonly T[],
  getCode: (item: T) => string,
  getLabel: (item: T) => string,
): T[] {
  return [...items].sort((a, b) => {
    if (getCode(a) === "OTHER") return 1;
    if (getCode(b) === "OTHER") return -1;
    return getLabel(a).localeCompare(getLabel(b));
  });
}
