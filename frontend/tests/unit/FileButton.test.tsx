import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { Description } from "@mui/icons-material";
import "../../src/i18n";
import FileButton from "../../src/components/FileButton";

describe("FileButton", () => {
  it("opens the file when available", () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    render(<FileButton available title="NFE" url="/file/" icon={Description} color="info" />);
    fireEvent.click(screen.getByTitle("NFE"));
    expect(open).toHaveBeenCalledWith("/file/", "_blank");
    open.mockRestore();
  });

  it("is disabled when there is no file", () => {
    render(<FileButton available={false} title="NFE" url="/file/" icon={Description} color="info" />);
    expect(screen.getByTitle("NFE: no file")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "NFE: no file" })).toBeDisabled();
  });
});
