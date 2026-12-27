import client from "./client";
import type { Expense, Scope } from "../types";

export const expensesPath = (scope: Scope): string => (scope === "PERSONAL" ? "/personal/expenses/" : "/expenses/");

export const listExpenses = async (params?: Record<string, string>, scope: Scope = "COMPANY"): Promise<Expense[]> => {
  const { data } = await client.get<Expense[]>(expensesPath(scope), { params });
  return data;
};

export const createExpense = async (expense: Partial<Expense>, receiptFile?: File, nfeFile?: File, paymentFile?: File, scope: Scope = "COMPANY"): Promise<Expense> => {
  const formData = new FormData();
  Object.entries(expense).forEach(([key, value]) => {
    if (value !== null && value !== undefined) formData.append(key, String(value));
  });
  if (receiptFile) formData.append("receipt_file", receiptFile);
  if (nfeFile) formData.append("nfe_file", nfeFile);
  if (paymentFile) formData.append("payment_file", paymentFile);
  const { data } = await client.post<Expense>(expensesPath(scope), formData);
  return data;
};

export const updateExpense = async (id: string, expense: Partial<Expense>, receiptFile?: File, nfeFile?: File, paymentFile?: File, scope: Scope = "COMPANY"): Promise<Expense> => {
  const formData = new FormData();
  Object.entries(expense).forEach(([key, value]) => {
    if (value !== null && value !== undefined) formData.append(key, String(value));
  });
  if (receiptFile) formData.append("receipt_file", receiptFile);
  if (nfeFile) formData.append("nfe_file", nfeFile);
  if (paymentFile) formData.append("payment_file", paymentFile);
  const { data } = await client.put<Expense>(`${expensesPath(scope)}${id}/`, formData);
  return data;
};

export const deleteExpense = async (id: string, scope: Scope = "COMPANY"): Promise<void> => {
  await client.delete(`${expensesPath(scope)}${id}/`);
};
