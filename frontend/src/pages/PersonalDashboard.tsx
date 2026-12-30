import { useState, useEffect } from "react";
import { Box, Card, CardContent, Typography, List, ListItem, ListItemText } from "@mui/material";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer,
} from "recharts";
import { useTranslation } from "react-i18next";
import { getPersonalDashboard } from "../api/dashboard";
import { listExpenses } from "../api/expenses";
import { listPersonalDeposits } from "../api/personalDeposits";
import { MonthFilter, YearFilter } from "../components/PageFilters";
import PageHeader from "../components/PageHeader";
import PieCard from "../components/PieCard";
import type { Expense, PersonalDashboardData, PersonalDeposit } from "../types";
import { DYNAMIC_COLORS } from "../utils/chartColors";
import { buildFilterParams, translateLabel } from "../utils/i18nHelpers";
import type { PieSlice } from "../utils/pieSlices";

const MONTH_KEYS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const DEPOSIT_COLOR = "#22c55e";
const EXPENSE_COLOR = "#ef4444";
const TOOLTIP_STYLE = { backgroundColor: "rgba(55,65,81,0.95)", border: "none", borderRadius: 8, color: "#fff" };

function toSlices<T>(items: T[], getName: (item: T) => string, getValue: (item: T) => number): PieSlice[] {
  const totals = new Map<string, number>();
  for (const item of items) totals.set(getName(item), (totals.get(getName(item)) || 0) + getValue(item));
  return Array.from(totals.entries())
    .map(([name, value], i) => ({ name, value, fill: DYNAMIC_COLORS[i % DYNAMIC_COLORS.length] }))
    .filter((slice) => slice.value > 0);
}

export default function PersonalDashboard() {
  const { t, i18n } = useTranslation();
  const numberLocale = i18n.language === "pt-BR" ? "pt-BR" : "en-US";
  const formatMoney = (value: number) =>
    "R$ " + Number(value).toLocaleString(numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [month, setMonth] = useState("");
  const [data, setData] = useState<PersonalDashboardData | null>(null);
  const [deposits, setDeposits] = useState<PersonalDeposit[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);

  useEffect(() => {
    let active = true;
    const params = buildFilterParams({ year, month });
    void getPersonalDashboard(params).then((value) => { if (active) setData(value); });
    void listPersonalDeposits(params).then((value) => { if (active) setDeposits(value); });
    void listExpenses(params, "PERSONAL").then((value) => { if (active) setExpenses(value); });
    return () => { active = false; };
  }, [year, month]);

  if (!data) return null;

  const depositsLabel = t("personalDashboard.deposits");
  const expensesLabel = t("dashboard.expenses");
  const totalCards = [
    { label: t("personalDashboard.totalDeposits"), value: data.summary.total_deposits_brl, color: DEPOSIT_COLOR },
    { label: t("dashboard.totalExpenses"), value: data.summary.total_expenses_brl, color: EXPENSE_COLOR },
  ];
  const monthlyData = data.monthly.map((m) => ({
    name: t("months." + MONTH_KEYS[m.month - 1]),
    [depositsLabel]: Number(m.deposits_brl),
    [expensesLabel]: Number(m.expenses_brl),
  }));
  const overviewSlices = [
    { name: depositsLabel, value: Number(data.summary.total_deposits_brl), fill: DEPOSIT_COLOR },
    { name: expensesLabel, value: Number(data.summary.total_expenses_brl), fill: EXPENSE_COLOR },
  ].filter((slice) => slice.value > 0);
  const depositSlices = toSlices(
    deposits, (d) => translateLabel(t, "personalDeposits.sources.", d.source_code, d.source_label), (d) => Number(d.amount),
  );
  const expenseSlices = toSlices(
    expenses, (e) => translateLabel(t, "expenses.categories.", e.category_code, e.category_label), (e) => Number(e.amount),
  );
  const activityColumns = Array.from(
    { length: Math.ceil(data.recent_activity.length / 10) }, (_, col) => data.recent_activity.slice(col * 10, (col + 1) * 10),
  );

  return (
    <Box>
      <PageHeader title={t("personalDashboard.title")} monthFilter={month} yearFilter={year}>
        <MonthFilter value={month} onChange={setMonth} />
        <YearFilter value={year} onChange={setYear} />
      </PageHeader>

      <Box sx={{ display: "flex", gap: 2, mb: 3 }}>
        {totalCards.map((card) => (
          <Card key={card.label} sx={{ flex: "1 1 0", minWidth: 0 }}>
            <CardContent sx={{ py: 1, "&:last-child": { pb: 1 } }}>
              <Typography color="text.secondary" gutterBottom>{card.label}</Typography>
              <Typography variant="h5" sx={{ color: card.color }}>{formatMoney(card.value)}</Typography>
            </CardContent>
          </Card>
        ))}
      </Box>

      {month ? (
        <PieCard title={t("dashboard.overview")} nameLabel={t("pie.type")} slices={overviewSlices} formatValue={formatMoney} mb={2} />
      ) : (
        <Card sx={{ mb: 2 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>{t("dashboard.overview")}</Typography>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis tickFormatter={(value) => Number(value).toLocaleString(numberLocale)} />
                <RechartsTooltip cursor={false} contentStyle={TOOLTIP_STYLE} formatter={(value) => formatMoney(Number(value))} />
                <Legend />
                <Area type="monotone" dataKey={depositsLabel} stroke={DEPOSIT_COLOR} fill={DEPOSIT_COLOR} fillOpacity={0.15} />
                <Area type="monotone" dataKey={expensesLabel} stroke={EXPENSE_COLOR} fill={EXPENSE_COLOR} fillOpacity={0.15} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 2 }}>
        <PieCard title={t("personalDashboard.depositsBySource")} nameLabel={t("personalDeposits.source")} slices={depositSlices} formatValue={formatMoney} />
        <PieCard title={t("dashboard.expensesByCategory")} nameLabel={t("expenses.category")} slices={expenseSlices} formatValue={formatMoney} />
      </Box>

      <Card sx={{ mt: 2 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>{t("dashboard.recentActivity")}</Typography>
          <Box sx={{ display: "flex", flexWrap: "wrap" }}>
            {activityColumns.map((items, col) => (
              <List key={items[0].date + "-" + col} dense sx={{ flex: "0 0 auto", minWidth: 300 }}>
                {items.map((item, i) => (
                  <ListItem key={item.type + "-" + item.date + "-" + i}>
                    <ListItemText
                      primary={item.description + " — " + formatMoney(item.amount_brl)}
                      secondary={t("common.types." + item.type) + " • " + item.date}
                    />
                  </ListItem>
                ))}
              </List>
            ))}
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}
