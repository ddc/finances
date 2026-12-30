import { describe, it, expect } from "vitest";
import { act, render, screen, fireEvent, within } from "@testing-library/react";
import i18n from "i18next";
import PieCard from "../../src/components/PieCard";

const SLICES = [
  { name: "Car", value: 100, fill: "#111111" },
  { name: "Housing", value: 300, fill: "#222222" },
  { name: "Health", value: 100, fill: "#333333" },
];

const renderCard = (slices = SLICES) =>
  render(<PieCard title="Expenses" nameLabel="Category" slices={slices} formatValue={(value) => "R$ " + value} />);

const cells = () => screen.getAllByRole("row").slice(1)
  .map((row) => within(row).getAllByRole("cell").map((cell) => cell.textContent));

describe("PieCard", () => {
  it("lists name, value and percent from the largest slice down", () => {
    renderCard();
    expect(cells()).toEqual([
      ["Housing", "R$ 300", "60.0%"],
      ["Car", "R$ 100", "20.0%"],
      ["Health", "R$ 100", "20.0%"],
    ]);
  });

  it("isolates a slice on click and restores all on the second click", () => {
    renderCard();
    fireEvent.click(screen.getByRole("button", { name: "Car" }));
    expect(cells().map((row) => row[2])).toEqual(["-", "100.0%", "-"]);
    fireEvent.click(screen.getByRole("button", { name: "Car" }));
    expect(cells().map((row) => row[2])).toEqual(["60.0%", "20.0%", "20.0%"]);
  });

  it("hides one slice with ctrl click", () => {
    renderCard();
    fireEvent.click(screen.getByRole("button", { name: "Housing" }), { ctrlKey: true });
    expect(cells().map((row) => row[2])).toEqual(["-", "50.0%", "50.0%"]);
  });

  it("sorts by name when the header is clicked", () => {
    renderCard();
    fireEvent.click(screen.getByText(/^Category/));
    expect(cells().map((row) => row[0])).toEqual(["Car", "Health", "Housing"]);
  });

  it("shows every slice when the isolated one is no longer in the data", () => {
    const { rerender } = renderCard();
    fireEvent.click(screen.getByRole("button", { name: "Car" }));
    rerender(<PieCard title="Expenses" nameLabel="Category" slices={SLICES.slice(1)} formatValue={String} />);
    expect(cells().map((row) => row[2])).toEqual(["75.0%", "25.0%"]);
  });

  it("shows the percent header and decimal comma in pt-BR", async () => {
    const previous = i18n.language;
    await act(async () => { await i18n.changeLanguage("pt-BR"); });
    try {
      renderCard();
      expect(screen.getByText("Porcentagem")).toBeInTheDocument();
      expect(cells().map((row) => row[2])).toEqual(["60,0%", "20,0%", "20,0%"]);
    } finally {
      await act(async () => { await i18n.changeLanguage(previous); });
    }
  });

  it("uses the value label when given and Amount otherwise", () => {
    const { rerender } = renderCard();
    expect(screen.getByText(/^Amount/)).toBeInTheDocument();
    rerender(<PieCard title="Count" nameLabel="Company" valueLabel="Deposits" slices={SLICES} formatValue={String} />);
    expect(screen.getByText(/^Deposits/)).toBeInTheDocument();
    expect(screen.queryByText(/^Amount/)).not.toBeInTheDocument();
  });

  it("shows the empty text without slices", () => {
    renderCard([]);
    expect(screen.getByText("No data")).toBeInTheDocument();
  });
});
