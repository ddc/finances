import { describe, it, expect } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import type { GridColDef } from "@mui/x-data-grid";
import StyledDataGrid from "../../src/components/StyledDataGrid";
import { columnValues, filterRows } from "../../src/utils/gridFilters";

const ROWS = [
  { id: 1, place: "Alpha", kind: "Rent", amount: "1000.00" },
  { id: 2, place: "Beta", kind: "Rent", amount: "200.00" },
  { id: 3, place: "", kind: "Water", amount: "30.00" },
];
const COLUMNS: GridColDef[] = [
  { field: "place", headerName: "Place", width: 150 },
  { field: "kind", headerName: "Kind", width: 150, valueGetter: (value: string) => value.toUpperCase() },
  { field: "amount", headerName: "Amount", width: 150, type: "number", valueFormatter: (value: string) => "R$ " + value },
  { field: "actions", headerName: "Actions", width: 100, filterable: false },
];

const renderGrid = () => render(<div style={{ width: 800 }}><StyledDataGrid rows={ROWS} columns={COLUMNS} disableVirtualization /></div>);
const openFilter = (column: string) => {
  fireEvent.click(screen.getByTitle("Filter by " + column));
  return within(screen.getByRole("dialog", { name: column }));
};
const places = () => screen.getAllByRole("row").slice(1).map((row) => row.querySelector('[data-field="place"]')?.textContent);

describe("gridFilters", () => {
  it("combines the filters of several columns", () => {
    expect(filterRows(ROWS, COLUMNS, { kind: ["RENT"], place: ["Beta", ""] }).map((r) => r.id)).toEqual([2]);
    expect(filterRows(ROWS, COLUMNS, {})).toHaveLength(3);
  });

  it("lists formatted values and sorts numbers by value", () => {
    expect(columnValues(ROWS, COLUMNS[2])).toEqual(["R$ 30.00", "R$ 200.00", "R$ 1000.00"]);
  });
});

describe("StyledDataGrid", () => {
  it("filters by the checked values and clears the filter", () => {
    renderGrid();
    expect(places()).toEqual(["Alpha", "Beta", ""]);
    let popover = openFilter("Place");
    fireEvent.click(popover.getByLabelText("Beta"));
    fireEvent.click(popover.getByLabelText("(empty)"));
    fireEvent.click(popover.getByText("Ok"));
    expect(places()).toEqual(["Beta", ""]);
    expect(screen.getByTitle("Filter by Place")).toHaveAttribute("aria-pressed", "true");
    popover = openFilter("Kind");
    fireEvent.click(popover.getByLabelText("WATER"));
    fireEvent.click(popover.getByText("Ok"));
    expect(places()).toEqual([""]);
    fireEvent.click(openFilter("Kind").getByText("Clear"));
    expect(places()).toEqual(["Beta", ""]);
  });

  it("searches values and selects all matches", () => {
    renderGrid();
    const popover = openFilter("Place");
    fireEvent.change(popover.getByRole("textbox", { name: "Search" }), { target: { value: "alp" } });
    expect(popover.queryByLabelText("Beta")).not.toBeInTheDocument();
    fireEvent.click(popover.getByLabelText("Select all"));
    fireEvent.click(popover.getByText("Ok"));
    expect(places()).toEqual(["Alpha"]);
  });

  it.each(["agua", "Água", "ÁGUA"])("ignores accents when searching for %s", (query) => {
    render(
      <div style={{ width: 800 }}>
        <StyledDataGrid rows={[{ id: 1, place: "Água" }, { id: 2, place: "Agua 2" }, { id: 3, place: "Gás" }]} columns={[COLUMNS[0]]} disableVirtualization />
      </div>,
    );
    const popover = openFilter("Place");
    fireEvent.change(popover.getByRole("textbox", { name: "Search" }), { target: { value: query } });
    expect(popover.getByLabelText("Água")).toBeInTheDocument();
    expect(popover.getByLabelText("Agua 2")).toBeInTheDocument();
    expect(popover.queryByLabelText("Gás")).not.toBeInTheDocument();
  });

  it("opens the filter without sorting, and sorts from the header", () => {
    renderGrid();
    fireEvent.click(openFilter("Amount").getByText("Cancel"));
    expect(places()).toEqual(["Alpha", "Beta", ""]);
    fireEvent.click(screen.getByText("Amount"));
    expect(places()).toEqual(["", "Beta", "Alpha"]);
    expect(screen.queryByTitle("Filter by Actions")).not.toBeInTheDocument();
  });
});
