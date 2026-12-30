import type { Theme } from "@mui/material";

export function scrollbarStyles({ palette }: Theme) {
  return {
    "&::-webkit-scrollbar": { width: 8, height: 8 },
    "&::-webkit-scrollbar-track, &::-webkit-scrollbar-corner": { backgroundColor: "transparent" },
    "&::-webkit-scrollbar-button": { display: "none" },
    "&::-webkit-scrollbar-thumb": { backgroundColor: palette.action.disabled, borderRadius: 4 },
    "&::-webkit-scrollbar-thumb:hover": { backgroundColor: palette.action.active },
    "@supports not selector(::-webkit-scrollbar)": { scrollbarWidth: "thin" as const, scrollbarColor: "rgba(128, 128, 128, 0.5) transparent" },
  };
}
