import { FormControl, InputLabel, MenuItem, Select, TextField } from "@mui/material";
import { useTranslation } from "react-i18next";
import type { CompanyOption } from "../types";
import { companyName, companyNames, sortOptionsOtherLast } from "../utils/i18nHelpers";

interface CompanyInvoiceFieldsProps {
  readonly companies: CompanyOption[];
  readonly selected: string[];
  readonly invoiceNumber: string;
  readonly onChange: (changes: { companies?: string[]; invoice_number?: string }) => void;
}

export default function CompanyInvoiceFields({ companies, selected, invoiceNumber, onChange }: CompanyInvoiceFieldsProps) {
  const { t } = useTranslation();
  return (
    <>
      <FormControl fullWidth>
        <InputLabel>{t("deposits.company")}</InputLabel>
        <Select
          multiple
          value={selected}
          label={t("deposits.company")}
          onChange={(e) => onChange({ companies: [e.target.value].flat() })}
          renderValue={(ids) => companyNames(t, companies, ids, "")}
        >
          {sortOptionsOtherLast(companies, (c) => c.code, (c) => companyName(t, c)).map((c) => (
            <MenuItem key={c.id} value={c.id}>{companyName(t, c)}</MenuItem>
          ))}
        </Select>
      </FormControl>
      <TextField
        label={t("deposits.invoiceNumber")} value={invoiceNumber}
        onChange={(e) => onChange({ invoice_number: e.target.value })}
      />
    </>
  );
}
