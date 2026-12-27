import client from "./client";
import type { ExpenseCategory, ExpenseSubCategory, Scope, CurrencyOption, BankOption, CompanyOption } from "../types";

const lookupPrefix = (scope: Scope): string => (scope === "PERSONAL" ? "/personal" : "");

export const listExpenseCategories = async (scope: Scope = "COMPANY"): Promise<ExpenseCategory[]> => {
  const { data } = await client.get<ExpenseCategory[]>(lookupPrefix(scope) + "/expense-categories/");
  return data;
};

export const listExpenseSubCategories = async (scope: Scope = "COMPANY"): Promise<ExpenseSubCategory[]> => {
  const { data } = await client.get<ExpenseSubCategory[]>(lookupPrefix(scope) + "/expense-sub-categories/");
  return data;
};

export const listCurrencies = async (): Promise<CurrencyOption[]> => {
  const { data } = await client.get<CurrencyOption[]>("/currencies/");
  return data;
};

export const listBanks = async (): Promise<BankOption[]> => {
  const { data } = await client.get<BankOption[]>("/banks/");
  return data;
};

export const listCompanies = async (): Promise<CompanyOption[]> => {
  const { data } = await client.get<CompanyOption[]>("/companies/");
  return data;
};
