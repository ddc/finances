import { describe, it, expect } from "vitest";
import { translateLabel, translateDefaultLabel, buildFilterParams, sortOptionsOtherLast } from "../../src/utils/i18nHelpers";

describe("translateLabel", () => {
  it("returns translation when key resolves", () => {
    const t = (key: string) => (key === "deposits.companies.DEEL" ? "Deel SA" : key);
    expect(translateLabel(t, "deposits.companies.", "DEEL", "Deel")).toBe("Deel SA");
  });

  it("returns fallback when key is identity", () => {
    const t = (key: string) => key;
    expect(translateLabel(t, "deposits.companies.", "UNKNOWN", "Unknown Co")).toBe("Unknown Co");
  });
});

describe("translateDefaultLabel", () => {
  const prefix = "expenses.subCategories.";
  const from = (labels: Record<string, string>) => (key: string) => labels[key.replace(prefix, "")] ?? key;
  const english = from({ WATER: "Water", RENT: "Rent" });
  const portuguese = from({ WATER: "Água", RENT: "Aluguel" });
  const languages = [english, portuguese];

  it("translates a label that is still the default", () => {
    expect(translateDefaultLabel(portuguese, languages, prefix, "WATER", "Water")).toBe("Água");
  });

  it("translates a default label written in Portuguese", () => {
    expect(translateDefaultLabel(english, languages, prefix, "WATER", "Água")).toBe("Water");
    expect(translateDefaultLabel(portuguese, languages, prefix, "WATER", "Água")).toBe("Água");
  });

  it("keeps a customized label", () => {
    expect(translateDefaultLabel(english, languages, prefix, "RENT", "Head Office")).toBe("Head Office");
    expect(translateDefaultLabel(portuguese, languages, prefix, "RENT", "Head Office")).toBe("Head Office");
  });

  it("keeps the label of an unknown or empty code", () => {
    expect(translateDefaultLabel(portuguese, languages, prefix, "TFE", "TFE")).toBe("TFE");
    expect(translateDefaultLabel(portuguese, languages, prefix, "", "")).toBe("");
  });
});

describe("buildFilterParams", () => {
  it("includes only truthy values", () => {
    expect(buildFilterParams({ year: "2026", month: "", category: "TAXES" })).toEqual({
      year: "2026",
      category: "TAXES",
    });
  });

  it("returns empty object when all values are empty", () => {
    expect(buildFilterParams({ a: "", b: "" })).toEqual({});
  });
});

describe("sortOptionsOtherLast", () => {
  type Row = { code: string; label: string };
  const code = (r: Row) => r.code;
  const label = (r: Row) => r.label;

  it("sorts alphabetically by label", () => {
    const items: Row[] = [
      { code: "B", label: "Banco B" },
      { code: "A", label: "Acme" },
      { code: "C", label: "Citi" },
    ];
    expect(sortOptionsOtherLast(items, code, label).map(code)).toEqual(["A", "B", "C"]);
  });

  it("places OTHER last regardless of label", () => {
    const items: Row[] = [
      { code: "OTHER", label: "Aardvark" },
      { code: "B", label: "Bank" },
      { code: "A", label: "Acme" },
    ];
    expect(sortOptionsOtherLast(items, code, label).map(code)).toEqual(["A", "B", "OTHER"]);
  });

  it("does not mutate the input array", () => {
    const items: Row[] = [
      { code: "B", label: "B" },
      { code: "A", label: "A" },
    ];
    const before = items.map(code);
    sortOptionsOtherLast(items, code, label);
    expect(items.map(code)).toEqual(before);
  });

  it("handles empty input", () => {
    expect(sortOptionsOtherLast<Row>([], code, label)).toEqual([]);
  });
});
