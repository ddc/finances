import { IconButton } from "@mui/material";
import type { SvgIconComponent } from "@mui/icons-material";
import { useTranslation } from "react-i18next";

interface FileButtonProps {
  readonly available: boolean;
  readonly title: string;
  readonly url: string;
  readonly icon: SvgIconComponent;
  readonly color: "info" | "success" | "warning" | "primary";
}

export default function FileButton({ available, title, url, icon: Icon, color }: FileButtonProps) {
  const { t } = useTranslation();

  if (!available) {
    const label = t("common.noFile", { name: title });
    return (
      <span title={label}>
        <IconButton size="small" aria-label={label} disabled><Icon fontSize="small" color="disabled" /></IconButton>
      </span>
    );
  }
  return (
    <IconButton size="small" title={title} onClick={() => window.open(url, "_blank")}>
      <Icon fontSize="small" color={color} />
    </IconButton>
  );
}
