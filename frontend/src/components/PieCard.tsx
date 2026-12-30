import { useState, type MouseEvent } from "react";
import { Box, Card, CardContent, Typography, useTheme } from "@mui/material";
import { PieChart, Pie, Tooltip as RechartsTooltip, ResponsiveContainer } from "recharts";
import { useTranslation } from "react-i18next";
import { sortSlices, toggleSlice, visibleSlices, type PieSlice, type SliceSort } from "../utils/pieSlices";
import { scrollbarStyles } from "../utils/scrollbar";

const CHART_HEIGHT = 300;

interface PieCardProps {
  readonly title: string;
  readonly nameLabel: string;
  readonly valueLabel?: string;
  readonly slices: PieSlice[];
  readonly formatValue: (value: number, symbol: string) => string;
  readonly mb?: number;
  readonly fullLegend?: boolean;
}

export default function PieCard({ title, nameLabel, valueLabel, slices, formatValue, mb = 0, fullLegend = false }: PieCardProps) {
  const { t, i18n } = useTranslation();
  const numberLocale = i18n.language === "pt-BR" ? "pt-BR" : "en-US";
  const theme = useTheme();
  const [selected, setSelected] = useState<string[]>([]);
  const [hovered, setHovered] = useState<string | null>(null);
  const [sort, setSort] = useState<SliceSort>({ key: "value", descending: true });

  const visible = visibleSlices(slices, selected);
  const visibleNames = new Set(visible.map((slice) => slice.name));
  const total = visible.reduce((sum, slice) => sum + slice.value, 0);
  const percent = (value: number) => ((value / total) * 100).toLocaleString(numberLocale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "%";
  const pieData = sortSlices(visible, { key: "value", descending: true }).map((slice) => ({
    ...slice,
    fillOpacity: hovered && hovered !== slice.name ? 0.3 : 1,
  }));

  const handleToggle = (event: MouseEvent, name: string) => {
    setSelected(toggleSlice(slices, selected, name, event.ctrlKey || event.metaKey || event.shiftKey));
  };
  const handleSort = (key: SliceSort["key"]) => {
    setSort((current) => ({ key, descending: current.key === key ? !current.descending : key === "value" }));
  };
  const sortArrow = (key: SliceSort["key"]) => {
    if (sort.key !== key) return "";
    return sort.descending ? " ▾" : " ▴";
  };

  return (
    <Card sx={{ mb }}>
      <CardContent>
        <Typography variant="h6" gutterBottom>{title}</Typography>
        {slices.length > 0 ? (
          <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: fullLegend ? "flex-start" : "center", gap: 2 }}>
            <Box sx={{ flex: "1 1 180px", minWidth: 0, height: CHART_HEIGHT }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    outerRadius="95%"
                    startAngle={90}
                    endAngle={-270}
                    dataKey="value"
                    stroke={visible.length > 1 ? theme.palette.background.paper : "none"}
                    strokeWidth={1}
                    isAnimationActive={false}
                  />
                  <RechartsTooltip
                    cursor={false}
                    content={({ active, payload }) => {
                      const slice = payload?.[0]?.payload as PieSlice | undefined;
                      if (!active || !slice) return null;
                      return (
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1, px: 1.5, py: 1, fontSize: 12, bgcolor: "background.paper", color: "text.primary", border: 1, borderColor: "divider", borderRadius: "2px", boxShadow: 3 }}>
                          <Box sx={{ width: 14, height: 4, borderRadius: 1, bgcolor: slice.fill }} />
                          <span>{slice.name}</span>
                          <strong>{formatValue(slice.value, slice.symbol ?? "")}</strong>
                          <span>{percent(slice.value)}</span>
                        </Box>
                      );
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </Box>
            <Box sx={{ flex: "0 1 auto", maxWidth: "100%", maxHeight: fullLegend ? "none" : CHART_HEIGHT, overflow: "auto", ...scrollbarStyles(theme) }}>
              <Box
                component="table"
                sx={{
                  borderCollapse: "collapse",
                  fontSize: 14,
                  "& th": { fontWeight: 500, color: "primary.main", cursor: "pointer", whiteSpace: "nowrap", userSelect: "none" },
                  "& th, & td": { px: 1, py: 0.5, textAlign: "right", borderBottom: 1, borderColor: "divider" },
                  "& th:first-of-type, & td:first-of-type": { textAlign: "left" },
                  "& td": { whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" },
                }}
              >
                <thead>
                  <tr>
                    <th onClick={() => handleSort("name")}>{nameLabel + sortArrow("name")}</th>
                    <th onClick={() => handleSort("value")}>{(valueLabel ?? t("pie.value")) + sortArrow("value")}</th>
                    <th onClick={() => handleSort("value")}>{t("pie.percent")}</th>
                  </tr>
                </thead>
                <tbody>
                  {sortSlices(slices, sort).map((slice) => {
                    const shown = visibleNames.has(slice.name);
                    return (
                      <Box
                        component="tr"
                        key={slice.name}
                        onMouseEnter={() => setHovered(shown ? slice.name : null)}
                        onMouseLeave={() => setHovered(null)}
                        sx={{ opacity: shown ? 1 : 0.4, "&:hover": { bgcolor: "action.hover" } }}
                      >
                        <td>
                          <Box
                            component="button"
                            type="button"
                            aria-pressed={shown}
                            onClick={(event: MouseEvent) => handleToggle(event, slice.name)}
                            sx={{ display: "flex", alignItems: "center", gap: 1, p: 0, border: 0, bgcolor: "transparent", color: "inherit", font: "inherit", textAlign: "left", whiteSpace: "normal", cursor: "pointer" }}
                          >
                            <Box component="span" sx={{ flex: "none", width: 14, height: 4, borderRadius: 1, bgcolor: slice.fill }} />
                            {slice.name}
                          </Box>
                        </td>
                        <td>{formatValue(slice.value, slice.symbol ?? "")}</td>
                        <td>{shown ? percent(slice.value) : "-"}</td>
                      </Box>
                    );
                  })}
                </tbody>
              </Box>
            </Box>
          </Box>
        ) : (
          <Box sx={{ height: CHART_HEIGHT, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Typography color="text.secondary">{t("common.noData")}</Typography>
          </Box>
        )}
      </CardContent>
    </Card>
  );
}
