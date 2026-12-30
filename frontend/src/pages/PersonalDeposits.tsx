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
import { listPersonalDeposits, listPersonalDepositSources, createPersonalDeposit, updatePersonalDeposit, deletePersonalDeposit } from "../api/personalDeposits";
import { listBanks, listCompanies } from "../api/lookups";
import { createTransfer, deleteTransfer, updateTransfer } from "../api/transfers";
import DataGridExport from "../components/DataGridExport";
import { MonthFilter, YearFilter } from "../components/PageFilters";
import DeleteDialog from "../components/DeleteDialog";
import PageHeader from "../components/PageHeader";
import PieCard from "../components/PieCard";
import type { BankOption, CompanyOption, PersonalDeposit, PersonalDepositSource } from "../types";
import CurrencyFlag from "../components/CurrencyFlag";
import { DYNAMIC_COLORS } from "../utils/chartColors";
import { companyNames, sortOptionsOtherLast, translateLabel } from "../utils/i18nHelpers";
import { formatTime, isTimeComplete, parseTime, today } from "../utils/time";

const COMPANY_TRANSFER = "COMPANY_TRANSFER";
const EMPTY_FORM = () => ({
  deposit_date: today(),
  deposit_time: null as Dayjs | null,
  source: "" as string,
  bank: "" as string,
  companies: [] as string[],
  invoice_number: "",
  amount: "",
  description: "",
});

export default function PersonalDeposits() {
  const { t, i18n } = useTranslation();
  const numberLocale = i18n.language === "pt-BR" ? "pt-BR" : "en-US";
  const formatNumber = (value: number) => Number(value).toLocaleString(numberLocale, { minimumFractionDigits: 2 });

  const { isAdmin } = useAuth();
  const [rows, setRows] = useState<PersonalDeposit[]>([]);
  const [sources, setSources] = useState<PersonalDepositSource[]>([]);
  const [companies, setCompanies] = useState<CompanyOption[]>([]);
  const [banks, setBanks] = useState<BankOption[]>([]);
  const [yearFilter, setYearFilter] = useState(String(new Date().getFullYear()));
  const [monthFilter, setMonthFilter] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const editingTransfer = rows.find((r) => r.id === editingId && r.from_transfer);
  const [form, setForm] = useState(EMPTY_FORM());
  const isTransfer = form.source === COMPANY_TRANSFER;
  const [submitted, setSubmitted] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const deletingTransfer = rows.some((r) => r.id === deleteId && r.from_transfer);
  const [depositFile, setDepositFile] = useState<File | null>(null);

  useEffect(() => { void listPersonalDepositSources().then(setSources); }, []);
  useEffect(() => { void listCompanies().then(setCompanies); }, []);
  useEffect(() => { void listBanks().then(setBanks); }, []);

  const load = useCallback(() => {
    const params: Record<string, string> = {};
    if (yearFilter) params.year = yearFilter;
    if (monthFilter) params.month = monthFilter;
    if (sourceFilter) params.source = sourceFilter;
    void listPersonalDeposits(params).then(setRows);
  }, [yearFilter, monthFilter, sourceFilter]);

  useEffect(() => { load(); }, [load]);

  const handleOpen = (deposit?: PersonalDeposit) => {
    if (deposit) {
      setEditingId(deposit.id);
      setForm({
        deposit_date: deposit.deposit_date,
        deposit_time: parseTime(deposit.deposit_time),
        source: deposit.source || (deposit.from_transfer ? COMPANY_TRANSFER : ""),
        bank: deposit.bank || "",
        companies: deposit.companies,
        invoice_number: deposit.invoice_number,
        amount: String(deposit.amount),
        description: deposit.description || "",
      });
    } else {
      setEditingId(null);
      const defaultSource = sources.find((s) => s.code === "OTHER") || sources[0];
      setForm({ ...EMPTY_FORM(), source: defaultSource ? defaultSource.id : "", bank: banks[0]?.id || "" });
    }
    setSubmitted(false);
    setDepositFile(null);
    setDialogOpen(true);
  };

  const handleSave = async () => {
    setSubmitted(true);
    if (!isTimeComplete(form.deposit_time)) return;
    if (!form.deposit_date || !form.source || !form.amount || (isTransfer && !form.bank)) return;
    const payload = {
      deposit_date: form.deposit_date,
      deposit_time: formatTime(form.deposit_time),
      source: form.source,
      companies: form.companies,
      invoice_number: form.invoice_number,
      amount: Number(form.amount),
      description: form.description,
    };
    if (isTransfer) {
      const transfer = {
        transfer_date: form.deposit_date,
        transfer_time: formatTime(form.deposit_time),
        bank: form.bank,
        companies: form.companies,
        invoice_number: form.invoice_number,
        amount_brl: Number(form.amount),
        description: form.description,
      };
      if (editingId) await updateTransfer(editingId, transfer, depositFile || undefined);
      else await createTransfer(transfer, depositFile || undefined);
    } else if (editingId) {
      await updatePersonalDeposit(editingId, payload, depositFile || undefined);
    } else {
      await createPersonalDeposit(payload, depositFile || undefined);
    }
    setDialogOpen(false);
    load();
  };

  const handleDelete = async () => {
    if (deleteId) {
      await (deletingTransfer ? deleteTransfer : deletePersonalDeposit)(deleteId);
      setDeleteId(null);
      load();
    }
  };

  const sourceName = (code: string, fallback: string) => {
    const key = "personalDeposits.sources." + code;
    const translated = t(key);
    return translated === key ? fallback : translated;
  };

  const bankName = (bank: BankOption) => translateLabel(t, "transfers.banks.", bank.code, bank.label);

  const filterOptions = [{ id: COMPANY_TRANSFER, code: COMPANY_TRANSFER, label: "Company Account" }, ...sources];

  const columns: GridColDef[] = [
    { field: "deposit_date", headerName: t("common.date"), width: 110 },
    { field: "deposit_time", headerName: t("common.time"), flex: 0.6, minWidth: 90 },
    { field: "source_label", headerName: t("personalDeposits.source"), flex: 1, minWidth: 140, valueGetter: (_value, row: PersonalDeposit) => sourceName(row.source_code, row.source_label) },
    { field: "company_label", headerName: t("deposits.company"), flex: 1.2, valueGetter: (_value, row: PersonalDeposit) => companyNames(t, companies, row.companies, row.company_label) },
    { field: "invoice_number", headerName: t("deposits.invoiceNumber"), flex: 0.8 },
    { field: "currency_code", headerName: t("deposits.currency"), flex: 0.6, minWidth: 110 },
    { field: "description", headerName: t("personalDeposits.description"), flex: 2 },
    { field: "amount", headerName: t("personalDeposits.amount"), flex: 1, type: "number", valueFormatter: (value: number) => formatNumber(Number(value)) },
    {
      field: "actions",
      headerName: t("common.actions"),
      width: isAdmin ? 115 : 60,
      sortable: false,
      filterable: false,
      renderCell: (params: { row: PersonalDeposit }) => (
        <>
          <FileButton
            available={params.row.has_deposit_file} title={t("personalDeposits.depositFile")} icon={Description} color="info"
            url={`/api/v1/${params.row.from_transfer ? "transfers" : "personal/deposits"}/${params.row.id}/file/`}
          />
          {isAdmin && (
            <IconButton size="small" title={t("common.edit")} onClick={() => handleOpen(params.row)}><Edit fontSize="small" /></IconButton>
          )}
          {isAdmin && (
            <IconButton size="small" title={t("common.delete")} color="error" onClick={() => setDeleteId(params.row.id)}><Delete fontSize="small" /></IconButton>
          )}
        </>
      ),
    } as GridColDef,
  ];

  const sourceTotals = filterOptions.map((source, i) => ({
    name: sourceName(source.code, source.label),
    value: rows.filter((r) => r.source_code === source.code).reduce((sum, r) => sum + Number(r.amount), 0),
    fill: DYNAMIC_COLORS[i % DYNAMIC_COLORS.length],
  })).filter((d) => d.value > 0);

  const selectedSource = filterOptions.find((s) => s.code === sourceFilter);
  const title = t("personalDeposits.title") + (selectedSource ? " (" + sourceName(selectedSource.code, selectedSource.label) + ")" : "");

  return (
    <Box>
      <PageHeader title={title} monthFilter={monthFilter} yearFilter={yearFilter}>
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>{t("personalDeposits.source")}</InputLabel>
          <Select value={sourceFilter} label={t("personalDeposits.source")} onChange={(e) => setSourceFilter(e.target.value)}>
            <MenuItem value="">{t("filters.all")}</MenuItem>
            {filterOptions.map((b) => (
              <MenuItem key={b.id} value={b.code}>{sourceName(b.code, b.label)}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <MonthFilter value={monthFilter} onChange={setMonthFilter} />
        <YearFilter value={yearFilter} onChange={setYearFilter} />
        {isAdmin && (
          <Button variant="contained" startIcon={<Add />} onClick={() => handleOpen()}>
            {t("personalDeposits.addDeposit")}
          </Button>
        )}
      </PageHeader>

      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, mb: 2 }}>
        <Card sx={{ minWidth: 200 }}>
          <CardContent sx={{ py: 1, "&:last-child": { pb: 1 } }}>
            <Typography color="text.secondary" variant="body2">{t("personalDeposits.total")}{" "}<CurrencyFlag code="BRL" /></Typography>
            <Typography variant="h6" sx={{ color: "#22c55e" }}>
              R$ {rows.reduce((sum, r) => sum + Number(r.amount), 0).toLocaleString(numberLocale, { minimumFractionDigits: 2 })}
            </Typography>
          </CardContent>
        </Card>
        {[...filterOptions].sort((a, b) => {
          if (a.code === "OTHER") return 1;
          if (b.code === "OTHER") return -1;
          return 0;
        }).map((source, i) => {
          const sourceTotal = rows.filter((r) => r.source_code === source.code).reduce((sum, r) => sum + Number(r.amount), 0);
          if (sourceTotal <= 0) return null;
          return (
            <Card key={source.code} sx={{ minWidth: 200 }}>
              <CardContent sx={{ py: 1, "&:last-child": { pb: 1 } }}>
                <Typography color="text.secondary" variant="body2">{"Total " + sourceName(source.code, source.label)}</Typography>
                <Typography variant="h6" sx={{ color: DYNAMIC_COLORS[i % DYNAMIC_COLORS.length] }}>
                  R$ {sourceTotal.toLocaleString(numberLocale, { minimumFractionDigits: 2 })}
                </Typography>
              </CardContent>
            </Card>
          );
        })}
        <Box sx={{ flexGrow: 1, display: "flex", justifyContent: "flex-end", alignItems: "center" }}>
          <DataGridExport rows={rows} columns={columns.filter((c) => c.field !== "actions")} filename="personal-deposits" />
        </Box>
      </Box>

      {sourceTotals.length > 0 && (
        <PieCard title={t("personalDashboard.depositsBySource")} nameLabel={t("personalDeposits.source")} slices={sourceTotals} formatValue={(value) => "R$ " + formatNumber(value)} mb={2} />
      )}

      <StyledDataGrid
        rows={rows}
        columns={columns}
        getRowId={(row) => row.id}
        autoHeight
        initialState={{ pagination: { paginationModel: { pageSize: 100 } } }}
      />

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editingId ? t("personalDeposits.editDeposit") : t("personalDeposits.addDeposit")}</DialogTitle>
        <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: "16px !important" }}>
          <DatePicker
            label={t("personalDeposits.depositDate")}
            value={form.deposit_date ? dayjs(form.deposit_date) : null}
            onChange={(v) => setForm({ ...form, deposit_date: v ? v.format("YYYY-MM-DD") : "" })}
            slotProps={{ textField: { required: true, error: submitted && !form.deposit_date } }}
          />
          <OptionalTimeField value={form.deposit_time} onChange={(v) => setForm({ ...form, deposit_time: v })} />
          <FormControl fullWidth required disabled={Boolean(editingTransfer)} error={submitted && !form.source}>
            <InputLabel>{t("personalDeposits.source")}</InputLabel>
            <Select value={form.source} label={t("personalDeposits.source")} onChange={(e) => setForm({ ...form, source: e.target.value })}>
              {(!editingId || editingTransfer) && <MenuItem value={COMPANY_TRANSFER}>{sourceName(COMPANY_TRANSFER, "Company Account")}</MenuItem>}
              {sortOptionsOtherLast(sources, (b) => b.code, (b) => sourceName(b.code, b.label)).map((b) => (
                <MenuItem key={b.id} value={b.id}>{sourceName(b.code, b.label)}</MenuItem>
              ))}
            </Select>
          </FormControl>
          {isTransfer && !editingId && (
            <FormControl fullWidth required error={submitted && !form.bank}>
              <InputLabel>{t("transfers.bank")}</InputLabel>
              <Select value={form.bank} label={t("transfers.bank")} onChange={(e) => setForm({ ...form, bank: e.target.value })}>
                {sortOptionsOtherLast(banks, (b) => b.code, (b) => bankName(b)).map((b) => (
                  <MenuItem key={b.id} value={b.id}>{bankName(b)}</MenuItem>
                ))}
              </Select>
            </FormControl>
          )}
          <CompanyInvoiceFields
            companies={companies} selected={form.companies} invoiceNumber={form.invoice_number}
            onChange={(changes) => setForm({ ...form, ...changes })}
          />
          <CurrencyField
            label={t("personalDeposits.amountBrl")} value={form.amount}
            onChange={(v) => setForm({ ...form, amount: v })}
            required error={submitted && !form.amount}
          />
          <TextField
            label={t("personalDeposits.description")} value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            multiline minRows={2}
          />
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Button variant="outlined" component="label">
              {t("personalDeposits.uploadDeposit")}
              <input type="file" accept=".pdf,.png,.jpg,.jpeg" hidden onChange={(e) => setDepositFile(e.target.files?.[0] || null)} />
            </Button>
            {depositFile && <Typography variant="body2">{depositFile.name}</Typography>}
            {!depositFile && editingId && rows.find((r) => r.id === editingId)?.has_deposit_file && (
              <Typography variant="body2" color="text.secondary">
                Current: Receipt uploaded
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
        message={t(deletingTransfer ? "deleteConfirm.companyTransfer" : "deleteConfirm.deposit")}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
      />
    </Box>
  );
}
