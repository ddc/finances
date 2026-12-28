import { useState } from "react";
import { Box, Button, Divider, Popover, TextField, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { searchText } from "../utils/gridFilters";

interface GridFilterPopoverProps {
  readonly anchorEl: HTMLElement;
  readonly title: string;
  readonly values: string[];
  readonly selected: string[];
  readonly onApply: (values: string[]) => void;
  readonly onClose: () => void;
}

const OPTION_SX = {
  display: "flex", alignItems: "center", gap: 1, px: 1, py: 0.5, fontSize: 13, cursor: "pointer",
  "&:hover": { backgroundColor: "action.hover" },
};

export default function GridFilterPopover({ anchorEl, title, values, selected, onApply, onClose }: GridFilterPopoverProps) {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState(() => new Set(selected));

  const query = searchText(search.trim());
  const matches = values.filter((value) => searchText(value).includes(query));
  const checkedMatches = matches.filter((value) => draft.has(value)).length;
  const allChecked = matches.length > 0 && checkedMatches === matches.length;

  const toggle = (items: string[], checked: boolean) => {
    const next = new Set(draft);
    for (const item of items) {
      if (checked) next.add(item);
      else next.delete(item);
    }
    setDraft(next);
  };

  return (
    <Popover
      open
      anchorEl={anchorEl}
      onClose={onClose}
      anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
      slotProps={{ paper: { sx: { width: 280, p: 1.5, colorScheme: (theme) => theme.palette.mode }, "aria-label": title, role: "dialog" } }}
    >
      <Typography variant="subtitle2" gutterBottom>{title}</Typography>
      <TextField
        size="small" fullWidth autoFocus placeholder={t("grid.search")} value={search}
        onChange={(e) => setSearch(e.target.value)}
        slotProps={{ htmlInput: { "aria-label": t("grid.search") } }}
      />
      <Box sx={{ my: 1, maxHeight: 260, overflowY: "auto", border: 1, borderColor: "divider", borderRadius: 1 }}>
        {matches.map((value) => (
          <Box component="label" key={value} sx={OPTION_SX}>
            <input type="checkbox" checked={draft.has(value)} onChange={(e) => toggle([value], e.target.checked)} />
            <Box component="span" sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {value || t("grid.empty")}
            </Box>
          </Box>
        ))}
        {matches.length === 0 && (
          <Typography variant="body2" color="text.secondary" sx={{ p: 1 }}>{t("grid.noValues")}</Typography>
        )}
      </Box>
      <Box component="label" sx={OPTION_SX}>
        <input
          type="checkbox" checked={allChecked} disabled={matches.length === 0}
          ref={(el) => { if (el) el.indeterminate = checkedMatches > 0 && !allChecked; }}
          onChange={(e) => toggle(matches, e.target.checked)}
        />
        {draft.size > 0 ? t("grid.selected", { count: draft.size }) : t("grid.selectAll")}
      </Box>
      <Divider sx={{ my: 1 }} />
      <Box sx={{ display: "flex", gap: 1 }}>
        <Button size="small" variant="contained" onClick={() => onApply([...draft])}>{t("grid.ok")}</Button>
        <Button size="small" onClick={onClose}>{t("common.cancel")}</Button>
        <Box sx={{ flexGrow: 1 }} />
        <Button size="small" color="error" disabled={selected.length === 0} onClick={() => onApply([])}>{t("grid.clear")}</Button>
      </Box>
    </Popover>
  );
}
