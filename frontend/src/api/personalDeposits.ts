import client from "./client";
import type { PersonalDeposit, PersonalDepositSource } from "../types";

const buildForm = (deposit: Partial<PersonalDeposit>, depositFile?: File): FormData => {
  const formData = new FormData();
  Object.entries(deposit).forEach(([key, value]) => {
    if (Array.isArray(value)) value.forEach((item) => formData.append(key, String(item)));
    else if (value !== null && value !== undefined) formData.append(key, String(value));
  });
  if (depositFile) formData.append("deposit_file", depositFile);
  return formData;
};

export const listPersonalDepositSources = async (): Promise<PersonalDepositSource[]> => {
  const { data } = await client.get<PersonalDepositSource[]>("/personal/deposit-sources/");
  return data;
};

export const listPersonalDeposits = async (params?: Record<string, string>): Promise<PersonalDeposit[]> => {
  const { data } = await client.get<PersonalDeposit[]>("/personal/deposits/", { params });
  return data;
};

export const createPersonalDeposit = async (deposit: Partial<PersonalDeposit>, depositFile?: File): Promise<PersonalDeposit> => {
  const { data } = await client.post<PersonalDeposit>("/personal/deposits/", buildForm(deposit, depositFile));
  return data;
};

export const updatePersonalDeposit = async (id: string, deposit: Partial<PersonalDeposit>, depositFile?: File): Promise<PersonalDeposit> => {
  const { data } = await client.put<PersonalDeposit>(`/personal/deposits/${id}/`, buildForm(deposit, depositFile));
  return data;
};

export const deletePersonalDeposit = async (id: string): Promise<void> => {
  await client.delete(`/personal/deposits/${id}/`);
};
