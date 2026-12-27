import { useMemo, useState } from "react";
import { Box, IconButton } from "@mui/material";
import { FilterAlt } from "@mui/icons-material";
import { DataGrid, type DataGridProps, type GridColDef } from "@mui/x-data-grid";
import { ptBR, enUS } from "@mui/x-data-grid/locales";
import { useTranslation } from "react-i18next";
import GridFilterPopover from "./GridFilterPopover";
import { columnValues, filterRows, withoutFilter, type GridFilters } from "../utils/gridFilters";

export default function StyledDataGrid({ rows = [], columns, sx, ...props }: DataGridProps) {
  const { t, i18n } = useTranslation();
  const localeText = i18n.language === "pt-BR"
    ? ptBR.components.MuiDataGrid.defaultProps.localeText
    : enUS.components.MuiDataGrid.defaultProps.localeText;

  const [filters, setFilters] = useState<GridFilters>({});
  const [openFilter, setOpenFilter] = useState<{ field: string; anchorEl: HTMLElement } | null>(null);

  const visibleRows = useMemo(() => filterRows(rows, columns, filters), [rows, columns, filters]);
  const openColumn = openFilter && columns.find((column) => column.field === openFilter.field);

  const applyFilter = (field: string, values: string[]) => {
    setFilters((current) => {
      const others = withoutFilter(current, field);
      return values.length > 0 ? { ...others, [field]: values } : others;
    });
    setOpenFilter(null);
  };

  const valuesFor = (column: GridColDef) =>
    columnValues(filterRows(rows, columns, withoutFilter(filters, column.field)), column);

  const gridColumns = columns.map((column): GridColDef => {
    if (column.renderHeader || column.filterable === false) return column;
    const label = column.headerName || column.field;
    const active = column.field in filters;
    return {
      ...column,
      renderHeader: () => (
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, minWidth: 0 }}>
          <Box component="span" className="MuiDataGrid-columnHeaderTitle">{label}</Box>
          <IconButton
            size="small"
            title={t("grid.filterBy", { column: label })}
            aria-pressed={active}
            className={active ? "grid-filter grid-filter-active" : "grid-filter"}
            onClick={(e) => { e.stopPropagation(); setOpenFilter({ field: column.field, anchorEl: e.currentTarget }); }}
            onKeyDown={(e) => e.stopPropagation()}
          >
            <FilterAlt sx={{ fontSize: 16 }} />
          </IconButton>
        </Box>
      ),
    };
  });

  return (
    <>
      <DataGrid
        pageSizeOptions={[10, 25, 50, 75, 100]}
        localeText={localeText}
        rowHeight={36}
        columnHeaderHeight={36}
        showCellVerticalBorder
        showColumnVerticalBorder
        disableColumnMenu
        disableColumnFilter
        disableRowSelectionOnClick
        {...props}
        rows={visibleRows}
        columns={gridColumns}
        sx={[
          {
            fontSize: 13,
            borderRadius: "2px",
            "& .MuiDataGrid-columnHeader": { backgroundColor: "background.paper" },
            "& .MuiDataGrid-columnHeaderTitle": { fontWeight: 500 },
            "& .MuiDataGrid-cell:focus, & .MuiDataGrid-columnHeader:focus": { outlineOffset: -1 },
            "& .grid-filter": { p: 0.25, color: "text.disabled" },
            "& .grid-filter-active": { color: "primary.main" },
          },
          ...(Array.isArray(sx) ? sx : [sx]),
        ]}
      />
      {openFilter && openColumn && (
        <GridFilterPopover
          key={openFilter.field}
          anchorEl={openFilter.anchorEl}
          title={openColumn.headerName || openColumn.field}
          values={valuesFor(openColumn)}
          selected={filters[openFilter.field] ?? []}
          onApply={(values) => applyFilter(openFilter.field, values)}
          onClose={() => setOpenFilter(null)}
        />
      )}
    </>
  );
}
