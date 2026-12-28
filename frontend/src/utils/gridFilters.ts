import type { GridColDef, GridValidRowModel } from "@mui/x-data-grid";

export type GridFilters = Record<string, string[]>;

type CellFn = (value: unknown, row: GridValidRowModel, column: GridColDef, apiRef: unknown) => unknown;

function rawValue(row: GridValidRowModel, column: GridColDef): unknown {
  const value: unknown = row[column.field];
  return column.valueGetter ? (column.valueGetter as unknown as CellFn)(value, row, column, null) : value;
}

export function cellText(row: GridValidRowModel, column: GridColDef): string {
  const raw = rawValue(row, column);
  const value = column.valueFormatter ? (column.valueFormatter as unknown as CellFn)(raw, row, column, null) : raw;
  return value === null || value === undefined ? "" : String(value as string | number | boolean);
}

export function filterRows<T extends GridValidRowModel>(rows: readonly T[], columns: readonly GridColDef[], filters: GridFilters): T[] {
  const active = columns
    .filter((column) => column.field in filters)
    .map((column) => ({ column, values: new Set(filters[column.field]) }));
  return rows.filter((row) => active.every(({ column, values }) => values.has(cellText(row, column))));
}

export function columnValues(rows: readonly GridValidRowModel[], column: GridColDef): string[] {
  const values = new Map<string, unknown>();
  for (const row of rows) values.set(cellText(row, column), rawValue(row, column));
  return [...values.entries()]
    .sort(([textA, rawA], [textB, rawB]) => (
      column.type === "number" ? Number(rawA) - Number(rawB) : textA.localeCompare(textB, undefined, { numeric: true })
    ))
    .map(([text]) => text);
}

export function searchText(value: string): string {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

export function withoutFilter(filters: GridFilters, field: string): GridFilters {
  return Object.fromEntries(Object.entries(filters).filter(([key]) => key !== field));
}
