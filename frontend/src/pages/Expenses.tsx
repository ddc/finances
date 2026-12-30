import { useState, useEffect, useCallback } from "react";
import {
  Box, Typography, Button, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, FormControl, InputLabel, Select, MenuItem, IconButton,
  Card, CardContent,
} from "@mui/material";
import { Add, Edit, Delete, Description, Receipt, AccountBalance } from "@mui/icons-material";
import { useTranslation } from "react-i18next";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import dayjs from "dayjs";
import type { GridColDef } from "@mui/x-data-grid";
import CurrencyField from "../components/CurrencyField";
import FileButton from "../components/FileButton";
import StyledDataGrid from "../components/StyledDataGrid";
import { useAuth } from "../hooks/useAuth";
import { listExpenses, createExpense, updateExpense, deleteExpense, expensesPath } from "../api/expenses";
import { listExpenseCategories, listExpenseSubCategories } from "../api/lookups";
import DataGridExport from "../components/DataGridExport";
import { MonthFilter, YearFilter } from "../components/PageFilters";
import DeleteDialog from "../components/DeleteDialog";
import PageHeader from "../components/PageHeader";
import PieCard from "../components/PieCard";
import type { Expense, ExpenseCategory, ExpenseSubCategory, Scope } from "../types";
import CurrencyFlag from "../components/CurrencyFlag";
import { DYNAMIC_COLORS } from "../utils/chartColors";
import { sortOptionsOtherLast, translateDefaultLabel } from "../utils/i18nHelpers";
import { today } from "../utils/time";

const EMPTY_FORM = () => ({ expense_date: today(), category: "" as string, sub_category: "" as string, description: "", amount: "" });

interface ExpensesProps {
  readonly scope?: Scope;
}

export default function Expenses({ scope = "COMPANY" }: ExpensesProps) {
  const { t, i18n } = useTranslation();
  const numberLocale = i18n.language === "pt-BR" ? "pt-BR" : "en-US";
  const fileUrl = (id: string, type: string) => `/api/v1${expensesPath(scope)}${id}/file/${type}/`;
  const formatNumber = (value: number) => Number(value).toLocaleString(numberLocale, { minimumFractionDigits: 2 });

  const { isAdmin } = useAuth();
  const [rows, setRows] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<ExpenseCategory[]>([]);
  const [subCategories, setSubCategories] = useState<ExpenseSubCategory[]>([]);
  const [yearFilter, setYearFilter] = useState(String(new Date().getFullYear()));
  const [monthFilter, setMonthFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [subCategoryFilter, setSubCategoryFilter] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM());
  const [submitted, setSubmitted] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [nfeFile, setNfeFile] = useState<File | null>(null);
  const [paymentFile, setPaymentFile] = useState<File | null>(null);

  useEffect(() => { void listExpenseCategories(scope).then(setCategories); }, [scope]);
  useEffect(() => { void listExpenseSubCategories(scope).then(setSubCategories); }, [scope]);

  const selectedSubCategory = subCategories.find((s) => s.id === subCategoryFilter);

  const load = useCallback(() => {
    const params: Record<string, string> = {};
    if (yearFilter) params.year = yearFilter;
    if (monthFilter) params.month = monthFilter;
    if (categoryFilter) params.category = categoryFilter;
    if (selectedSubCategory) {
      params.category = selectedSubCategory.parent_code;
      params.sub_category = selectedSubCategory.code;
    }
    void listExpenses(params, scope).then(setRows);
  }, [scope, yearFilter, monthFilter, categoryFilter, selectedSubCategory]);

  useEffect(() => { load(); }, [load]);

  const handleOpen = (expense?: Expense) => {
    if (expense) {
      setEditingId(expense.id);
      setForm({
        expense_date: expense.expense_date,
        category: expense.category,
        sub_category: expense.sub_category || "",
        description: expense.description,
        amount: String(expense.amount),
      });
    } else {
      setEditingId(null);
      const defaultCat = categories.find((c) => c.code === "OTHER");
      setForm({ ...EMPTY_FORM(), category: defaultCat ? defaultCat.id : (categories[0]?.id || "") });
    }
    setSubmitted(false);
    setReceiptFile(null);
    setNfeFile(null);
    setPaymentFile(null);
    setDialogOpen(true);
  };

  const handleSave = async () => {
    setSubmitted(true);
    if (!form.expense_date || !form.category || !form.amount) return;
    const selectedCat = categories.find((c) => c.id === form.category);
    if (selectedCat?.code === "OTHER" && !form.description) return;
    const payload: Partial<Expense> = {
      expense_date: form.expense_date,
      category: form.category,
      sub_category: form.sub_category || null,
      description: form.description,
      amount: Number(form.amount),
    };
    if (editingId) {
      await updateExpense(editingId, payload, receiptFile || undefined, nfeFile || undefined, paymentFile || undefined, scope);
    } else {
      await createExpense(payload, receiptFile || undefined, nfeFile || undefined, paymentFile || undefined, scope);
    }
    setDialogOpen(false);
    load();
  };

  const handleDelete = async () => {
    if (deleteId) {
      await deleteExpense(deleteId, scope);
      setDeleteId(null);
      load();
    }
  };

  const selectedCatCode = categories.find((c) => c.id === form.category)?.code;
  const availableSubCategories = subCategories.filter((s) => s.parent === form.category);

  const categoryName = (code: string, fallback: string) => {
    const key = "expenses.categories." + code;
    const translated = t(key);
    return translated === key ? fallback : translated;
  };

  const translateCategory = (row: Expense) => categoryName(row.category_code, row.category_label);
  const languages = ["en", "pt-BR"].map((language) => i18n.getFixedT(language));
  const subCategoryName = (code: string, label: string) =>
    translateDefaultLabel(t, languages, "expenses.subCategories.", code, label);
  const translateSubCategory = (row: Expense) => subCategoryName(row.sub_category_code ?? "", row.sub_category_label ?? "");

  const columns: GridColDef[] = [
    { field: "expense_date", headerName: t("common.date"), width: 110 },
    { field: "category_label", headerName: t("expenses.category"), flex: 1, valueGetter: (_value, row: Expense) => translateCategory(row) },
    { field: "sub_category_label", headerName: t("expenses.subCategory"), flex: 1, valueGetter: (_value, row: Expense) => translateSubCategory(row) },
    { field: "description", headerName: t("expenses.description"), flex: 2 },
    { field: "amount", headerName: t("expenses.amount"), flex: 1, type: "number", valueFormatter: (value: number) => formatNumber(Number(value)) },
    {
      field: "actions",
      headerName: t("common.actions"),
      width: isAdmin ? 175 : 130,
      sortable: false,
      filterable: false,
      renderCell: (params: { row: Expense }) => (
        <>
          <FileButton
            available={params.row.has_receipt_file} title={t("expenses.receiptFile")} icon={Description} color="info"
            url={fileUrl(params.row.id, "receipt")}
          />
          <FileButton
            available={params.row.has_nfe_file} title={t("expenses.nfeFile")} icon={Receipt} color="success"
            url={fileUrl(params.row.id, "nfe")}
          />
          <FileButton
            available={params.row.has_payment_file} title={t("expenses.paymentFile")} icon={AccountBalance} color="warning"
            url={fileUrl(params.row.id, "payment")}
          />
          {isAdmin && (
            <>
              <IconButton size="small" title={t("common.edit")} onClick={() => handleOpen(params.row)}><Edit fontSize="small" /></IconButton>
              <IconButton size="small" title={t("common.delete")} color="error" onClick={() => setDeleteId(params.row.id)}><Delete fontSize="small" /></IconButton>
            </>
          )}
        </>
      ),
    } as GridColDef,
  ];

  // Pie chart data: breakdown by category
  const pieData = categories.map((cat, i) => ({
    name: categoryName(cat.code, cat.label),
    value: rows.filter((r) => r.category_code === cat.code).reduce((sum, r) => sum + Number(r.amount), 0),
    fill: DYNAMIC_COLORS[i % DYNAMIC_COLORS.length],
  })).filter((d) => d.value > 0);

  const subCategorySliceName = (row: Expense) => {
    const name = translateSubCategory(row);
    if (!name) return translateCategory(row);
    return categoryFilter ? name : name + " (" + translateCategory(row) + ")";
  };
  const subCategoryTotals = new Map<string, number>();
  for (const row of rows) {
    const name = subCategorySliceName(row);
    subCategoryTotals.set(name, (subCategoryTotals.get(name) ?? 0) + Number(row.amount));
  }
  const subCategoryPieData = Array.from(subCategoryTotals.entries())
    .filter(([, value]) => value > 0)
    .sort(([, a], [, b]) => b - a)
    .map(([name, value], i) => ({ name, value, fill: DYNAMIC_COLORS[i % DYNAMIC_COLORS.length] }));

  const filterSubCategories = subCategories.filter((s) => !categoryFilter || s.parent_code === categoryFilter);
  const subCategoryOptionLabel = (s: ExpenseSubCategory) => {
    const name = subCategoryName(s.code, s.label);
    if (categoryFilter) return name;
    const parent = categories.find((c) => c.id === s.parent);
    return name + " (" + categoryName(s.parent_code, parent?.label ?? s.parent_code) + ")";
  };
  const selectedCategory = categories.find((c) => c.code === (selectedSubCategory?.parent_code ?? categoryFilter));
  const titleFilters = [
    selectedCategory && categoryName(selectedCategory.code, selectedCategory.label),
    selectedSubCategory && subCategoryName(selectedSubCategory.code, selectedSubCategory.label),
  ].filter(Boolean).join(" / ");
  const title = t(scope === "PERSONAL" ? "expenses.titlePersonal" : "expenses.title")
    + (titleFilters ? " (" + titleFilters + ")" : "");

  return (
    <Box>
      <PageHeader title={title} monthFilter={monthFilter} yearFilter={yearFilter}>
        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel>{t("filters.category")}</InputLabel>
          <Select value={categoryFilter} label={t("filters.category")} onChange={(e) => { setCategoryFilter(e.target.value); setSubCategoryFilter(""); }}>
            <MenuItem value="">{t("filters.all")}</MenuItem>
            {categories.map((c) => (
              <MenuItem key={c.id} value={c.code}>{categoryName(c.code, c.label)}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 160 }} disabled={filterSubCategories.length === 0}>
          <InputLabel>{t("filters.subCategory")}</InputLabel>
          <Select value={subCategoryFilter} label={t("filters.subCategory")} onChange={(e) => setSubCategoryFilter(e.target.value)}>
            <MenuItem value="">{t("filters.all")}</MenuItem>
            {sortOptionsOtherLast(filterSubCategories, (s) => s.code, subCategoryOptionLabel).map((s) => (
              <MenuItem key={s.id} value={s.id}>{subCategoryOptionLabel(s)}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <MonthFilter value={monthFilter} onChange={setMonthFilter} />
        <YearFilter value={yearFilter} onChange={setYearFilter} />
        {isAdmin && (
          <Button variant="contained" startIcon={<Add />} onClick={() => handleOpen()}>
            {t("expenses.addExpense")}
          </Button>
        )}
      </PageHeader>

      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, mb: 2 }}>
        <Card sx={{ minWidth: 200 }}>
          <CardContent sx={{ py: 1, "&:last-child": { pb: 1 } }}>
            <Typography color="text.secondary" variant="body2">{t("expenses.total")}{" "}<CurrencyFlag code="BRL" /></Typography>
            <Typography variant="h6" sx={{ color: "#ef4444" }}>
              R$ {rows.reduce((sum, r) => sum + Number(r.amount), 0).toLocaleString(numberLocale, { minimumFractionDigits: 2 })}
            </Typography>
          </CardContent>
        </Card>
        {[...categories].sort((a, b) => {
          if (a.code === "OTHER") return 1;
          if (b.code === "OTHER") return -1;
          return 0;
        }).map((cat, i) => {
          const catTotal = rows.filter((r) => r.category_code === cat.code).reduce((sum, r) => sum + Number(r.amount), 0);
          if (catTotal <= 0) return null;
          return (
            <Card key={cat.code} sx={{ minWidth: 200 }}>
              <CardContent sx={{ py: 1, "&:last-child": { pb: 1 } }}>
                <Typography color="text.secondary" variant="body2">{"Total " + categoryName(cat.code, cat.label)}</Typography>
                <Typography variant="h6" sx={{ color: DYNAMIC_COLORS[i % DYNAMIC_COLORS.length] }}>
                  R$ {catTotal.toLocaleString(numberLocale, { minimumFractionDigits: 2 })}
                </Typography>
              </CardContent>
            </Card>
          );
        })}
        <Box sx={{ flexGrow: 1, display: "flex", justifyContent: "flex-end", alignItems: "center" }}>
          <DataGridExport rows={rows} columns={columns.filter((c) => c.field !== "actions")} filename={scope === "PERSONAL" ? "expenses-personal" : "expenses"} />
        </Box>
      </Box>

      <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 2, mb: 2 }}>
        <PieCard title={t("dashboard.expensesByCategory")} nameLabel={t("expenses.category")} slices={pieData} formatValue={(value) => "R$ " + formatNumber(value)} fullLegend />
        <PieCard title={t("dashboard.expensesBySubCategory")} nameLabel={t("expenses.subCategory")} slices={subCategoryPieData} formatValue={(value) => "R$ " + formatNumber(value)} fullLegend />
      </Box>

      <StyledDataGrid
        rows={rows}
        columns={columns}
        getRowId={(row) => row.id}
        autoHeight
        initialState={{ pagination: { paginationModel: { pageSize: 100 } } }}
      />

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editingId ? t("expenses.editExpense") : t("expenses.addExpense")}</DialogTitle>
        <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: "16px !important" }}>
          <DatePicker
            label={t("expenses.date")}
            value={form.expense_date ? dayjs(form.expense_date) : null}
            onChange={(v) => setForm({ ...form, expense_date: v ? v.format("YYYY-MM-DD") : "" })}
            slotProps={{ textField: { required: true, error: submitted && !form.expense_date } }}
          />
          <FormControl fullWidth required error={submitted && !form.category}>
            <InputLabel>{t("expenses.category")}</InputLabel>
            <Select value={form.category} label={t("expenses.category")} onChange={(e) => setForm({ ...form, category: e.target.value, sub_category: "" })}>
              {sortOptionsOtherLast(categories, (c) => c.code, (c) => categoryName(c.code, c.label)).map((c) => (
                <MenuItem key={c.id} value={c.id}>{categoryName(c.code, c.label)}</MenuItem>
              ))}
            </Select>
          </FormControl>
          {availableSubCategories.length > 0 && (
            <FormControl fullWidth>
              <InputLabel>{t("expenses.subCategory")}</InputLabel>
              <Select
                value={form.sub_category}
                label={t("expenses.subCategory")}
                onChange={(e) => setForm({ ...form, sub_category: e.target.value })}
              >
                <MenuItem value="">{t("filters.all")}</MenuItem>
                {sortOptionsOtherLast(availableSubCategories, (s) => s.code, (s) => subCategoryName(s.code, s.label)).map((s) => (
                  <MenuItem key={s.id} value={s.id}>{subCategoryName(s.code, s.label)}</MenuItem>
                ))}
              </Select>
            </FormControl>
          )}
          <TextField
            label={t("expenses.description")} value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            required={selectedCatCode === "OTHER"}
            error={submitted && selectedCatCode === "OTHER" && !form.description}
          />
          <CurrencyField label={t("expenses.amount")} value={form.amount} onChange={(v) => setForm({ ...form, amount: v })} required error={submitted && !form.amount} />
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Button variant="outlined" component="label">
              {t("expenses.uploadNfe")}
              <input type="file" accept=".pdf,.png,.jpg,.jpeg" hidden onChange={(e) => setNfeFile(e.target.files?.[0] || null)} />
            </Button>
            {nfeFile && <Typography variant="body2">{nfeFile.name}</Typography>}
            {!nfeFile && editingId && rows.find((r) => r.id === editingId)?.has_nfe_file && (
              <Typography variant="body2" color="text.secondary">
                Current: NFE uploaded
              </Typography>
            )}
          </Box>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Button variant="outlined" component="label">
              {t("expenses.uploadReceipt")}
              <input type="file" accept=".pdf,.png,.jpg,.jpeg" hidden onChange={(e) => setReceiptFile(e.target.files?.[0] || null)} />
            </Button>
            {receiptFile && <Typography variant="body2">{receiptFile.name}</Typography>}
            {!receiptFile && editingId && rows.find((r) => r.id === editingId)?.has_receipt_file && (
              <Typography variant="body2" color="text.secondary">
                Current: Receipt uploaded
              </Typography>
            )}
          </Box>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Button variant="outlined" component="label">
              {t("expenses.uploadPayment")}
              <input type="file" accept=".pdf,.png,.jpg,.jpeg" hidden onChange={(e) => setPaymentFile(e.target.files?.[0] || null)} />
            </Button>
            {paymentFile && <Typography variant="body2">{paymentFile.name}</Typography>}
            {!paymentFile && editingId && rows.find((r) => r.id === editingId)?.has_payment_file && (
              <Typography variant="body2" color="text.secondary">
                Current: Payment Receipt uploaded
              </Typography>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>{t("common.cancel")}</Button>
          <Button variant="contained" onClick={handleSave}>{t("common.save")}</Button>
        </DialogActions>
      </Dialog>

      <DeleteDialog
        open={Boolean(deleteId)}
        message={t("deleteConfirm.expense")}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
      />
    </Box>
  );
}
