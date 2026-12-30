import { useState, useEffect, useCallback } from "react";
import {
  Box, Typography, Button, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, FormControl, InputLabel, Select, MenuItem, IconButton,
  Card, CardContent,
} from "@mui/material";
import { Add, Edit, Delete, Description } from "@mui/icons-material";
import { useTranslation } from "react-i18next";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import dayjs, { type Dayjs } from "dayjs";
import type { GridColDef } from "@mui/x-data-grid";
import CompanyInvoiceFields from "../components/CompanyInvoiceFields";
import CurrencyField from "../components/CurrencyField";
import FileButton from "../components/FileButton";
import OptionalTimeField from "../components/OptionalTimeField";
import StyledDataGrid from "../components/StyledDataGrid";
import { useAuth } from "../hooks/useAuth";
import { listTransfers, createTransfer, updateTransfer, deleteTransfer } from "../api/transfers";
import { listBanks, listCompanies } from "../api/lookups";
import DataGridExport from "../components/DataGridExport";
import { MonthFilter, YearFilter } from "../components/PageFilters";
import DeleteDialog from "../components/DeleteDialog";
import PageHeader from "../components/PageHeader";
import PieCard from "../components/PieCard";
import type { Transfer, BankOption, CompanyOption } from "../types";
import CurrencyFlag from "../components/CurrencyFlag";
import { DYNAMIC_COLORS } from "../utils/chartColors";
import { companyNames, sortOptionsOtherLast } from "../utils/i18nHelpers";
import { formatTime, isTimeComplete, parseTime, today } from "../utils/time";

const EMPTY_FORM = () => ({
  transfer_date: today(),
  transfer_time: null as Dayjs | null,
  bank: "" as string,
  companies: [] as string[],
  invoice_number: "",
  amount_brl: "",
  description: "",
});

export default function Transfers() {
  const { t, i18n } = useTranslation();
  const numberLocale = i18n.language === "pt-BR" ? "pt-BR" : "en-US";
  const formatNumber = (value: number) => Number(value).toLocaleString(numberLocale, { minimumFractionDigits: 2 });

  const { isAdmin } = useAuth();
  const [rows, setRows] = useState<Transfer[]>([]);
  const [banks, setBanks] = useState<BankOption[]>([]);
  const [companies, setCompanies] = useState<CompanyOption[]>([]);
  const [yearFilter, setYearFilter] = useState(String(new Date().getFullYear()));
  const [monthFilter, setMonthFilter] = useState("");
  const [bankFilter, setBankFilter] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM());
  const [submitted, setSubmitted] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [transferFile, setTransferFile] = useState<File | null>(null);

  useEffect(() => { void listBanks().then(setBanks); }, []);
  useEffect(() => { void listCompanies().then(setCompanies); }, []);

  const load = useCallback(() => {
    const params: Record<string, string> = {};
    if (yearFilter) params.year = yearFilter;
    if (monthFilter) params.month = monthFilter;
    if (bankFilter) params.bank = bankFilter;
    void listTransfers(params).then(setRows);
  }, [yearFilter, monthFilter, bankFilter]);

  useEffect(() => { load(); }, [load]);

  const handleOpen = (transfer?: Transfer) => {
    if (transfer) {
      setEditingId(transfer.id);
      setForm({
        transfer_date: transfer.transfer_date,
        transfer_time: parseTime(transfer.transfer_time),
        bank: transfer.bank,
        companies: transfer.companies,
        invoice_number: transfer.invoice_number,
        amount_brl: String(transfer.amount_brl),
        description: transfer.description || "",
      });
    } else {
      setEditingId(null);
      const defaultBank = banks[0];
      setForm({ ...EMPTY_FORM(), bank: defaultBank ? defaultBank.id : "" });
    }
    setSubmitted(false);
    setTransferFile(null);
    setDialogOpen(true);
  };

  const handleSave = async () => {
    setSubmitted(true);
    if (!isTimeComplete(form.transfer_time)) return;
    if (!form.transfer_date || !form.bank || !form.amount_brl) return;
    const payload = {
      transfer_date: form.transfer_date,
      transfer_time: formatTime(form.transfer_time),
      bank: form.bank,
      companies: form.companies,
      invoice_number: form.invoice_number,
      amount_brl: Number(form.amount_brl),
      description: form.description,
    };
    if (editingId) {
      await updateTransfer(editingId, payload, transferFile || undefined);
    } else {
      await createTransfer(payload, transferFile || undefined);
    }
    setDialogOpen(false);
    load();
  };

  const handleDelete = async () => {
    if (deleteId) {
      await deleteTransfer(deleteId);
      setDeleteId(null);
      load();
    }
  };

  const bankName = (code: string, fallback: string) => {
    const key = "transfers.banks." + code;
    const translated = t(key);
    return translated === key ? fallback : translated;
  };

  const columns: GridColDef[] = [
    { field: "transfer_date", headerName: t("common.date"), width: 110 },
    { field: "transfer_time", headerName: t("common.time"), flex: 0.6, minWidth: 90 },
    { field: "company_label", headerName: t("deposits.company"), flex: 1.2, valueGetter: (_value, row: Transfer) => companyNames(t, companies, row.companies, row.company_label) },
    { field: "invoice_number", headerName: t("deposits.invoiceNumber"), flex: 0.8 },
    { field: "bank_label", headerName: t("transfers.bank"), flex: 1, valueGetter: (_value, row: Transfer) => bankName(row.bank_code, row.bank_label) },
    { field: "currency_code", headerName: t("deposits.currency"), flex: 0.6, minWidth: 110 },
    { field: "description", headerName: t("transfers.description"), flex: 2 },
    { field: "amount_brl", headerName: t("transfers.amount"), flex: 1, type: "number", valueFormatter: (value: number) => formatNumber(Number(value)) },
    {
      field: "actions",
      headerName: t("common.actions"),
      width: isAdmin ? 115 : 60,
      sortable: false,
      filterable: false,
      renderCell: (params: { row: Transfer }) => (
        <>
          <FileButton
            available={params.row.has_transfer_file} title={t("transfers.transferFile")} icon={Description} color="info"
            url={`/api/v1/transfers/${params.row.id}/file/`}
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

  // Pie chart data: breakdown by bank
  const bankTotals = banks.map((bank, i) => ({
    name: bankName(bank.code, bank.label),
    value: rows.filter((r) => r.bank_code === bank.code).reduce((sum, r) => sum + Number(r.amount_brl), 0),
    fill: DYNAMIC_COLORS[i % DYNAMIC_COLORS.length],
  })).filter((d) => d.value > 0);

  const selectedBank = banks.find((b) => b.code === bankFilter);
  const title = t("transfers.title") + (selectedBank ? " (" + bankName(selectedBank.code, selectedBank.label) + ")" : "");

  return (
    <Box>
      <PageHeader title={title} monthFilter={monthFilter} yearFilter={yearFilter}>
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>{t("filters.bank")}</InputLabel>
          <Select value={bankFilter} label={t("filters.bank")} onChange={(e) => setBankFilter(e.target.value)}>
            <MenuItem value="">{t("filters.all")}</MenuItem>
            {banks.map((b) => (
              <MenuItem key={b.id} value={b.code}>{bankName(b.code, b.label)}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <MonthFilter value={monthFilter} onChange={setMonthFilter} />
        <YearFilter value={yearFilter} onChange={setYearFilter} />
        {isAdmin && (
          <Button variant="contained" startIcon={<Add />} onClick={() => handleOpen()}>
            {t("transfers.addTransfer")}
          </Button>
        )}
      </PageHeader>

      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, mb: 2 }}>
        <Card sx={{ minWidth: 200 }}>
          <CardContent sx={{ py: 1, "&:last-child": { pb: 1 } }}>
            <Typography color="text.secondary" variant="body2">{t("transfers.total")}{" "}<CurrencyFlag code="BRL" /></Typography>
            <Typography variant="h6" sx={{ color: "#22c55e" }}>
              R$ {rows.reduce((sum, r) => sum + Number(r.amount_brl), 0).toLocaleString(numberLocale, { minimumFractionDigits: 2 })}
            </Typography>
          </CardContent>
        </Card>
        {[...banks].sort((a, b) => {
          if (a.code === "OTHER") return 1;
          if (b.code === "OTHER") return -1;
          return 0;
        }).map((bank, i) => {
          const bankTotal = rows.filter((r) => r.bank_code === bank.code).reduce((sum, r) => sum + Number(r.amount_brl), 0);
          if (bankTotal <= 0) return null;
          return (
            <Card key={bank.code} sx={{ minWidth: 200 }}>
              <CardContent sx={{ py: 1, "&:last-child": { pb: 1 } }}>
                <Typography color="text.secondary" variant="body2">{"Total " + bankName(bank.code, bank.label)}</Typography>
                <Typography variant="h6" sx={{ color: DYNAMIC_COLORS[i % DYNAMIC_COLORS.length] }}>
                  R$ {bankTotal.toLocaleString(numberLocale, { minimumFractionDigits: 2 })}
                </Typography>
              </CardContent>
            </Card>
          );
        })}
        <Box sx={{ flexGrow: 1, display: "flex", justifyContent: "flex-end", alignItems: "center" }}>
          <DataGridExport rows={rows} columns={columns.filter((c) => c.field !== "actions")} filename="transfers" />
        </Box>
      </Box>

      {bankTotals.length > 0 && (
        <PieCard title={t("dashboard.transfersByBank")} nameLabel={t("transfers.bank")} slices={bankTotals} formatValue={(value) => "R$ " + formatNumber(value)} mb={2} />
      )}

      <StyledDataGrid
        rows={rows}
        columns={columns}
        getRowId={(row) => row.id}
        autoHeight
        initialState={{ pagination: { paginationModel: { pageSize: 100 } } }}
      />

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editingId ? t("transfers.editTransfer") : t("transfers.addTransfer")}</DialogTitle>
        <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: "16px !important" }}>
          <DatePicker
            label={t("transfers.transferDate")}
            value={form.transfer_date ? dayjs(form.transfer_date) : null}
            onChange={(v) => setForm({ ...form, transfer_date: v ? v.format("YYYY-MM-DD") : "" })}
            slotProps={{ textField: { required: true, error: submitted && !form.transfer_date } }}
          />
          <OptionalTimeField value={form.transfer_time} onChange={(v) => setForm({ ...form, transfer_time: v })} />
          <CompanyInvoiceFields
            companies={companies} selected={form.companies} invoiceNumber={form.invoice_number}
            onChange={(changes) => setForm({ ...form, ...changes })}
          />
          <FormControl fullWidth required error={submitted && !form.bank}>
            <InputLabel>{t("transfers.bank")}</InputLabel>
            <Select value={form.bank} label={t("transfers.bank")} onChange={(e) => setForm({ ...form, bank: e.target.value })}>
              {sortOptionsOtherLast(banks, (b) => b.code, (b) => bankName(b.code, b.label)).map((b) => (
                <MenuItem key={b.id} value={b.id}>{bankName(b.code, b.label)}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <CurrencyField
            label={t("transfers.amountBrl")} value={form.amount_brl}
            onChange={(v) => setForm({ ...form, amount_brl: v })}
            required error={submitted && !form.amount_brl}
          />
          <TextField
            label={t("transfers.description")} value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            multiline minRows={2}
          />
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Button variant="outlined" component="label">
              {t("transfers.uploadTransfer")}
              <input type="file" accept=".pdf,.png,.jpg,.jpeg" hidden onChange={(e) => setTransferFile(e.target.files?.[0] || null)} />
            </Button>
            {transferFile && <Typography variant="body2">{transferFile.name}</Typography>}
            {!transferFile && editingId && rows.find((r) => r.id === editingId)?.has_transfer_file && (
              <Typography variant="body2" color="text.secondary">
                Current: Transfer uploaded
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
        message={t("deleteConfirm.transfer")}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
      />
    </Box>
  );
}
