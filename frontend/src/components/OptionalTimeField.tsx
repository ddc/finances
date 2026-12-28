import { TimeField } from "@mui/x-date-pickers/TimeField";
import type { Dayjs } from "dayjs";
import { useTranslation } from "react-i18next";

interface OptionalTimeFieldProps {
  readonly value: Dayjs | null;
  readonly onChange: (value: Dayjs | null) => void;
}

export default function OptionalTimeField({ value, onChange }: OptionalTimeFieldProps) {
  const { t } = useTranslation();
  return <TimeField label={t("common.time")} value={value} onChange={onChange} format="HH:mm:ss" ampm={false} clearable />;
}
