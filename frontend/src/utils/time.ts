import dayjs, { type Dayjs } from "dayjs";

export const parseTime = (value: string | null): Dayjs | null => (value ? dayjs("2000-01-01T" + value) : null);

export const formatTime = (value: Dayjs | null): string => (value ? value.format("HH:mm:ss") : "");

export const isTimeComplete = (value: Dayjs | null): boolean => value === null || value.isValid();

export const today = (): string => dayjs().format("YYYY-MM-DD");
