import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AuthContext, type AuthContextType } from "../../src/hooks/useAuth";
import { ThemeModeContext } from "../../src/hooks/useThemeMode";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import Expenses from "../../src/pages/Expenses";
import Deposits from "../../src/pages/Deposits";
import Transfers from "../../src/pages/Transfers";
import NfeSamples from "../../src/pages/NfeSamples";
import Dashboard from "../../src/pages/Dashboard";
import Login from "../../src/pages/Login";
import PersonalDashboard from "../../src/pages/PersonalDashboard";
import PersonalDeposits from "../../src/pages/PersonalDeposits";

const mockLogin = vi.fn();
const mockAuth: AuthContextType = {
  user: { id: "1", username: "admin", role: "admin" },
  token: "test-token",
  login: mockLogin,
  logout: async () => {},
  isAdmin: true,
};

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <ThemeModeContext.Provider value={{ mode: "light", toggleMode: () => {} }}>
        <AuthContext.Provider value={mockAuth}>
          <MemoryRouter>{children}</MemoryRouter>
        </AuthContext.Provider>
      </ThemeModeContext.Provider>
    </LocalizationProvider>
  );
}

// --- Mock API modules ---

const mockListExpenses = vi.fn();
const mockCreateExpense = vi.fn().mockResolvedValue({ id: "e2" });
const mockUpdateExpense = vi.fn().mockResolvedValue({ id: "e1" });
const mockDeleteExpense = vi.fn().mockResolvedValue(undefined);

// noinspection JSUnusedGlobalSymbols
vi.mock("../../src/api/expenses", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../src/api/expenses")>()),
  listExpenses: (...args: unknown[]) => mockListExpenses(...args),
  createExpense: (...args: unknown[]) => mockCreateExpense(...args),
  updateExpense: (...args: unknown[]) => mockUpdateExpense(...args),
  deleteExpense: (...args: unknown[]) => mockDeleteExpense(...args),
}));

const mockListDeposits = vi.fn();
const mockCreateDeposit = vi.fn().mockResolvedValue({ id: "d2" });
const mockDeleteDeposit = vi.fn().mockResolvedValue(undefined);

// noinspection JSUnusedGlobalSymbols
vi.mock("../../src/api/deposits", () => ({
  listDeposits: (...args: unknown[]) => mockListDeposits(...args),
  createDeposit: (...args: unknown[]) => mockCreateDeposit(...args),
  updateDeposit: vi.fn().mockResolvedValue({ id: "d1" }),
  deleteDeposit: (...args: unknown[]) => mockDeleteDeposit(...args),
}));

const mockListTransfers = vi.fn();
const mockCreateTransfer = vi.fn().mockResolvedValue({ id: "t2" });
const mockUpdateTransfer = vi.fn().mockResolvedValue({ id: "t1" });
const mockDeleteTransfer = vi.fn().mockResolvedValue(undefined);

// noinspection JSUnusedGlobalSymbols
vi.mock("../../src/api/transfers", () => ({
  listTransfers: (...args: unknown[]) => mockListTransfers(...args),
  createTransfer: (...args: unknown[]) => mockCreateTransfer(...args),
  updateTransfer: (...args: unknown[]) => mockUpdateTransfer(...args),
  deleteTransfer: (...args: unknown[]) => mockDeleteTransfer(...args),
}));

const mockListNfeSamples = vi.fn();
const mockCreateNfeSample = vi.fn().mockResolvedValue({ id: "n2" });
const mockDeleteNfeSample = vi.fn().mockResolvedValue(undefined);

// noinspection JSUnusedGlobalSymbols
vi.mock("../../src/api/nfeSamples", () => ({
  listNfeSamples: (...args: unknown[]) => mockListNfeSamples(...args),
  createNfeSample: (...args: unknown[]) => mockCreateNfeSample(...args),
  updateNfeSample: vi.fn().mockResolvedValue({ id: "n1" }),
  deleteNfeSample: (...args: unknown[]) => mockDeleteNfeSample(...args),
}));

const COMPANY_CATEGORIES = [
  { id: "c1", code: "TAXES", label: "Taxes" },
  { id: "c2", code: "OTHER", label: "Other" },
];
const PERSONAL_CATEGORIES = [{ id: "p1", code: "HOUSING", label: "Housing" }];
const mockListExpenseCategories = vi.fn();

vi.mock("../../src/api/lookups", () => ({
  listExpenseCategories: (...args: unknown[]) => mockListExpenseCategories(...args),
  listExpenseSubCategories: vi.fn().mockResolvedValue([
    { id: "s1", parent: "c1", parent_code: "TAXES", code: "TFE", label: "TFE" },
    { id: "s2", parent: "c1", parent_code: "TAXES", code: "IRPF", label: "IRPF" },
  ]),
  listCurrencies: vi.fn().mockResolvedValue([
    { id: "cu1", code: "USD", label: "US Dollar", symbol: "$" },
    { id: "cu2", code: "EUR", label: "Euro", symbol: "€" },
  ]),
  listBanks: vi.fn().mockResolvedValue([
    { id: "b1", code: "SANTANDER", label: "Santander" },
  ]),
  listCompanies: vi.fn().mockResolvedValue([
    { id: "co1", code: "DEEL", label: "Deel" },
  ]),
}));

const mockGetDashboard = vi.fn();
const mockGetPersonalDashboard = vi.fn();

const mockListPersonalDeposits = vi.fn();
const mockCreatePersonalDeposit = vi.fn().mockResolvedValue({ id: "pd2" });
const mockUpdatePersonalDeposit = vi.fn().mockResolvedValue({ id: "pd1" });
const mockDeletePersonalDeposit = vi.fn().mockResolvedValue(undefined);

vi.mock("../../src/api/personalDeposits", () => ({
  listPersonalDepositSources: vi.fn().mockResolvedValue([{ id: "so1", code: "OTHER", label: "Other" }]),
  listPersonalDeposits: (...args: unknown[]) => mockListPersonalDeposits(...args),
  createPersonalDeposit: (...args: unknown[]) => mockCreatePersonalDeposit(...args),
  updatePersonalDeposit: (...args: unknown[]) => mockUpdatePersonalDeposit(...args),
  deletePersonalDeposit: (...args: unknown[]) => mockDeletePersonalDeposit(...args),
}));

// noinspection JSUnusedGlobalSymbols
vi.mock("../../src/api/dashboard", () => ({
  getDashboard: (...args: unknown[]) => mockGetDashboard(...args),
  getPersonalDashboard: (...args: unknown[]) => mockGetPersonalDashboard(...args),
}));

// --- Test data ---

const EXPENSE_ROW = {
  id: "e1", expense_date: "2026-01-05", category: "c1", category_code: "TAXES",
  category_label: "Taxes", sub_category: "s1", sub_category_code: "TFE", sub_category_label: "TFE",
  description: "Tax", amount: 100, has_receipt_file: true,
  has_nfe_file: false, has_payment_file: true,
  created_by: "admin", created_at: "2026-01-05", updated_at: "2026-01-05",
};

const DEPOSIT_ROW = {
  id: "d1", deposit_date: "2026-01-02", company: "co1", company_code: "DEEL",
  company_label: "Deel", invoice_number: "INV-001",
  period_start: "2025-12-21", period_end: "2025-12-27", currency: "cu1",
  currency_code: "USD", currency_symbol: "$", exchange_rate: 5.28,
  exchange_rate_effective: 5.2834, spread: null, operation_cost: 12.50, financial_operation_tax: 3.25,
  amount_foreign: 1115, amount_brl: 5894, has_nfe_file: true, has_invoice_file: true, has_transaction_file: true,
  has_conversion_file: true,
  created_by: "admin", created_at: "2026-01-02", updated_at: "2026-01-02",
};

const TRANSFER_ROW = {
  id: "t1", transfer_date: "2026-01-02", bank: "b1",
  bank_code: "SANTANDER", bank_label: "Santander", amount_brl: 5890,
  companies: ["co1"], company_label: "Deel", invoice_number: "2026-1", currency_code: "BRL",
  description: "", has_transfer_file: true, created_by: "admin",
  created_at: "2026-01-02", updated_at: "2026-01-02",
};

const NFE_ROW = {
  id: "n1", description: "Test NFE", body: "<xml>test body</xml>",
  created_by: "admin", created_at: "2026-01-01", updated_at: "2026-01-01",
};

const DASHBOARD_DATA = {
  year: 2026, month: null, currency: "USD",
  ptax_compra: "5.70", ptax_venda: "5.71", ptax_data_hora: "2026-04-04 13:09:20",
  summary: {
    income_by_currency: { USD: 1115 }, total_income_brl: 5894,
    total_expenses_brl: 100, total_transferred_brl: 5890, net_balance_brl: -96,
  },
  monthly: [{ month: 1, income_brl: 5894, income_foreign: 1115, expenses_brl: 100, transferred_brl: 5890 }],
  recent_activity: [
    { type: "deposit", description: "Deel INV-001", amount_brl: 5894, date: "2026-01-02" },
    { type: "expense", description: "Taxes", amount_brl: 100, date: "2026-01-05" },
    { type: "transfer", description: "Santander", amount_brl: 5890, date: "2026-01-02" },
  ],
};

beforeEach(() => {
  vi.clearAllMocks();
  mockListExpenseCategories.mockImplementation((scope?: string) => Promise.resolve(scope === "PERSONAL" ? [] : COMPANY_CATEGORIES));
  mockListExpenses.mockResolvedValue([EXPENSE_ROW]);
  mockListDeposits.mockResolvedValue([DEPOSIT_ROW]);
  mockListTransfers.mockResolvedValue([TRANSFER_ROW]);
  mockListNfeSamples.mockResolvedValue([NFE_ROW]);
  mockGetDashboard.mockResolvedValue(DASHBOARD_DATA);
});

// ==================== Expenses ====================

describe("Expenses page", () => {
  it("renders page with summary cards", async () => {
    render(<Wrapper><Expenses /></Wrapper>);
    await waitFor(() => expect(screen.getByText(/Total BRL/)).toBeInTheDocument());
    expect(mockListExpenses).toHaveBeenCalled();
  });

  it("opens add dialog and validates required fields", async () => {
    render(<Wrapper><Expenses /></Wrapper>);
    await waitFor(() => screen.getByText("Add Expense"));
    fireEvent.click(screen.getByText("Add Expense"));
    expect(screen.getByText("Save")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Save"));
    expect(mockCreateExpense).not.toHaveBeenCalled();
  });

  it("closes dialog on cancel", async () => {
    render(<Wrapper><Expenses /></Wrapper>);
    await waitFor(() => screen.getByText("Add Expense"));
    fireEvent.click(screen.getByText("Add Expense"));
    expect(screen.getByText("Save")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Cancel"));
    await waitFor(() => expect(screen.queryByText("Save")).not.toBeInTheDocument());
  });

  it("renders with empty data", async () => {
    mockListExpenses.mockResolvedValue([]);
    render(<Wrapper><Expenses /></Wrapper>);
    await waitFor(() => expect(screen.getByText("Add Expense")).toBeInTheDocument());
  });

  it("calls API on load with filters", async () => {
    render(<Wrapper><Expenses /></Wrapper>);
    await waitFor(() => expect(mockListExpenses).toHaveBeenCalled());
  });

  it("renders Payment Receipt icon for row with has_payment_file=true", async () => {
    render(<Wrapper><Expenses /></Wrapper>);
    await waitFor(() => expect(mockListExpenses).toHaveBeenCalled());
    expect(await screen.findByTitle("Payment Receipt")).toBeInTheDocument();
  });

  it("shows Payment Receipt upload button in dialog", async () => {
    render(<Wrapper><Expenses /></Wrapper>);
    await waitFor(() => screen.getByText("Add Expense"));
    fireEvent.click(screen.getByText("Add Expense"));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Upload Payment Receipt")).toBeInTheDocument();
  });

  it("opens payment file URL when Payment Receipt icon is clicked", async () => {
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
    render(<Wrapper><Expenses /></Wrapper>);
    const icon = await screen.findByTitle("Payment Receipt");
    fireEvent.click(icon);
    expect(openSpy).toHaveBeenCalledWith(`/api/v1/expenses/${EXPENSE_ROW.id}/file/payment/`, "_blank");
    openSpy.mockRestore();
  });

  it("deletes an expense via deleteExpense when confirmed", async () => {
    render(<Wrapper><Expenses /></Wrapper>);
    await waitFor(() => expect(mockListExpenses).toHaveBeenCalled());
    fireEvent.click(await screen.findByTitle("Delete"));
    const confirm = await screen.findByRole("dialog");
    fireEvent.click(within(confirm).getByText("Delete"));
    await waitFor(() => expect(mockDeleteExpense).toHaveBeenCalledWith(EXPENSE_ROW.id, "COMPANY"));
  });

  it("submits uploaded receipt file to createExpense", async () => {
    mockListExpenses.mockResolvedValue([]);
    render(<Wrapper><Expenses /></Wrapper>);
    await waitFor(() => screen.getByText("Add Expense"));
    fireEvent.click(screen.getByText("Add Expense"));
    const dialog = await screen.findByRole("dialog");
    const desc = within(dialog).getByRole("textbox", { name: /^Notes/ }) as HTMLInputElement;
    fireEvent.change(desc, { target: { value: "Receipt test" } });
    const amount = within(dialog).getByRole("textbox", { name: /^Amount BRL/ }) as HTMLInputElement;
    fireEvent.change(amount, { target: { value: "50.00" } });
    fireEvent.blur(amount);
    const uploadBtn = within(dialog).getByText("Upload Receipt");
    const fileInput = uploadBtn.parentElement!.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], "receipt.png", { type: "image/png" });
    fireEvent.change(fileInput, { target: { files: [file] } });
    fireEvent.click(within(dialog).getByText("Save"));
    await waitFor(() => expect(mockCreateExpense).toHaveBeenCalled());
    expect(mockCreateExpense.mock.calls[0][1]).toBe(file);
  });

  it("submits uploaded NFE file to createExpense", async () => {
    mockListExpenses.mockResolvedValue([]);
    render(<Wrapper><Expenses /></Wrapper>);
    await waitFor(() => screen.getByText("Add Expense"));
    fireEvent.click(screen.getByText("Add Expense"));
    const dialog = await screen.findByRole("dialog");
    const desc = within(dialog).getByRole("textbox", { name: /^Notes/ }) as HTMLInputElement;
    fireEvent.change(desc, { target: { value: "NFE test" } });
    const amount = within(dialog).getByRole("textbox", { name: /^Amount BRL/ }) as HTMLInputElement;
    fireEvent.change(amount, { target: { value: "50.00" } });
    fireEvent.blur(amount);
    const uploadBtn = within(dialog).getByText("Upload NFE");
    const fileInput = uploadBtn.parentElement!.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File([new Uint8Array([0x25, 0x50, 0x44, 0x46])], "nfe.pdf", { type: "application/pdf" });
    fireEvent.change(fileInput, { target: { files: [file] } });
    fireEvent.click(within(dialog).getByText("Save"));
    await waitFor(() => expect(mockCreateExpense).toHaveBeenCalled());
    expect(mockCreateExpense.mock.calls[0][2]).toBe(file);
  });

  it("submits uploaded payment receipt file to createExpense", async () => {
    mockListExpenses.mockResolvedValue([]);
    render(<Wrapper><Expenses /></Wrapper>);
    await waitFor(() => screen.getByText("Add Expense"));
    fireEvent.click(screen.getByText("Add Expense"));
    const dialog = await screen.findByRole("dialog");
    const getInput = (label: string) => within(dialog).getByRole("textbox", { name: new RegExp("^" + label) }) as HTMLInputElement;
    fireEvent.change(getInput("Notes"), { target: { value: "Office supplies" } });
    fireEvent.change(getInput("Amount BRL"), { target: { value: "99.00" } });
    fireEvent.blur(getInput("Amount BRL"));
    const uploadBtn = within(dialog).getByText("Upload Payment Receipt");
    const fileInput = uploadBtn.parentElement!.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File([new Uint8Array([0x25, 0x50, 0x44, 0x46])], "payment.pdf", { type: "application/pdf" });
    fireEvent.change(fileInput, { target: { files: [file] } });
    expect(within(dialog).getByText("payment.pdf")).toBeInTheDocument();
    fireEvent.click(within(dialog).getByText("Save"));
    await waitFor(() => expect(mockCreateExpense).toHaveBeenCalled());
    const callArgs = mockCreateExpense.mock.calls[0];
    expect(callArgs[3]).toBe(file);
  });

  it("shows 'Current: Payment Receipt uploaded' when editing an expense that has one", async () => {
    render(<Wrapper><Expenses /></Wrapper>);
    await waitFor(() => expect(mockListExpenses).toHaveBeenCalled());
    fireEvent.click(await screen.findByTitle("Edit"));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/Current: Payment Receipt uploaded/)).toBeInTheDocument();
  });

  it("filters by category code", async () => {
    render(<Wrapper><Expenses /></Wrapper>);
    await waitFor(() => expect(mockListExpenses).toHaveBeenCalled());
    fireEvent.mouseDown(screen.getAllByRole("combobox")[0]);
    fireEvent.click(await screen.findByRole("option", { name: "Taxes" }));
    await waitFor(() => expect(mockListExpenses).toHaveBeenLastCalledWith(expect.objectContaining({ category: "TAXES" }), "COMPANY"));
    expect(screen.getByRole("heading", { name: /^Expenses \(Taxes\) \d{4}$/ })).toBeInTheDocument();
  });

  it("filters by sub-category and clears it when the category changes", async () => {
    render(<Wrapper><Expenses /></Wrapper>);
    await waitFor(() => expect(mockListExpenses).toHaveBeenCalled());
    fireEvent.mouseDown(screen.getAllByRole("combobox")[1]);
    fireEvent.click(await screen.findByRole("option", { name: "TFE (Taxes)" }));
    await waitFor(() => expect(mockListExpenses).toHaveBeenLastCalledWith(expect.objectContaining({ category: "TAXES", sub_category: "TFE" }), "COMPANY"));
    expect(screen.getByRole("heading", { name: /^Expenses \(Taxes \/ TFE\) \d{4}$/ })).toBeInTheDocument();
    fireEvent.mouseDown(screen.getAllByRole("combobox")[0]);
    fireEvent.click(await screen.findByRole("option", { name: "Taxes" }));
    await waitFor(() => expect(mockListExpenses).toHaveBeenLastCalledWith(expect.not.objectContaining({ sub_category: "TFE" }), "COMPANY"));
    expect(screen.getByRole("heading", { name: /^Expenses \(Taxes\) \d{4}$/ })).toBeInTheDocument();
  });

  it("splits the sub-category pie by category and falls back to the category name", async () => {
    const row = { ...EXPENSE_ROW, sub_category_code: "SANTANDER", sub_category_label: "Santander" };
    mockListExpenses.mockResolvedValue([
      { ...row, id: "a", category_code: "CREDIT_CARD", category_label: "Credit Card", amount: 300 },
      { ...row, id: "b", category_code: "FINANCING", category_label: "Financing", amount: 200 },
      { ...row, id: "c", category_code: "OTHER", category_label: "Other", sub_category: null, sub_category_code: null, sub_category_label: null, amount: 100 },
    ]);
    render(<Wrapper><Expenses /></Wrapper>);
    const card = (await screen.findByRole("heading", { name: "Expenses by Sub-Category" })).parentElement!;
    expect((await within(card).findAllByRole("button")).map((button) => button.textContent))
      .toEqual(["Santander (Credit Card)", "Santander (Financing)", "Other"]);
  });

  it("shows Sub-Category field label when editing an expense in TAXES category", async () => {
    render(<Wrapper><Expenses /></Wrapper>);
    await waitFor(() => expect(mockListExpenses).toHaveBeenCalled());
    fireEvent.click(await screen.findByTitle("Edit"));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getAllByText("Sub-Category").length).toBeGreaterThan(0);
  });

  it("renders Sub-Category column and shows the row's sub_category label", async () => {
    render(<Wrapper><Expenses /></Wrapper>);
    await waitFor(() => expect(mockListExpenses).toHaveBeenCalled());
    expect((await screen.findAllByText("Sub-Category")).length).toBeGreaterThan(0);
    expect(await screen.findAllByText(EXPENSE_ROW.sub_category_label)).not.toHaveLength(0);
  });

  it("submits sub_category in payload when saving an edited expense", async () => {
    render(<Wrapper><Expenses /></Wrapper>);
    await waitFor(() => expect(mockListExpenses).toHaveBeenCalled());
    fireEvent.click(await screen.findByTitle("Edit"));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByText("Save"));
    await waitFor(() => expect(mockUpdateExpense).toHaveBeenCalled());
    const payload = mockUpdateExpense.mock.calls[0][1];
    expect(payload.sub_category).toBe(EXPENSE_ROW.sub_category);
  });

  it("omits sub_category (sends null) when editing an expense without one", async () => {
    mockListExpenses.mockResolvedValue([{ ...EXPENSE_ROW, sub_category: null, sub_category_code: null, sub_category_label: null }]);
    render(<Wrapper><Expenses /></Wrapper>);
    await waitFor(() => expect(mockListExpenses).toHaveBeenCalled());
    fireEvent.click(await screen.findByTitle("Edit"));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByText("Save"));
    await waitFor(() => expect(mockUpdateExpense).toHaveBeenCalled());
    const payload = mockUpdateExpense.mock.calls[0][1];
    expect(payload.sub_category).toBeNull();
  });
});

// ==================== Deposits ====================

describe("Deposits page", () => {
  it("renders page with currency cards", async () => {
    render(<Wrapper><Deposits /></Wrapper>);
    await waitFor(() => expect(screen.getByText(/Total BRL/)).toBeInTheDocument());
    expect(mockListDeposits).toHaveBeenCalled();
  });

  it("opens add dialog and validates", async () => {
    render(<Wrapper><Deposits /></Wrapper>);
    await waitFor(() => screen.getByText("Add Deposit"));
    fireEvent.click(screen.getByText("Add Deposit"));
    expect(screen.getByText("Save")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Save"));
    expect(mockCreateDeposit).not.toHaveBeenCalled();
  });

  it("closes dialog on cancel", async () => {
    render(<Wrapper><Deposits /></Wrapper>);
    await waitFor(() => screen.getByText("Add Deposit"));
    fireEvent.click(screen.getByText("Add Deposit"));
    expect(screen.getByText("Save")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Cancel"));
    await waitFor(() => expect(screen.queryByText("Save")).not.toBeInTheDocument());
  });

  it("renders with empty data", async () => {
    mockListDeposits.mockResolvedValue([]);
    render(<Wrapper><Deposits /></Wrapper>);
    await waitFor(() => expect(screen.getByText("Add Deposit")).toBeInTheDocument());
  });

  it("renders datagrid with all columns including VET and Operation Cost", async () => {
    render(<Wrapper><Deposits /></Wrapper>);
    await waitFor(() => expect(screen.getByText(/Total BRL/)).toBeInTheDocument());
    fireEvent.click(screen.getByTitle("Show extra columns"));
    expect(screen.getByText(/Effective Ex/)).toBeInTheDocument();
    expect(screen.getByText(/Operation Cost/)).toBeInTheDocument();
  });

  it("renders with deposit missing new optional fields", async () => {
    mockListDeposits.mockResolvedValue([{ ...DEPOSIT_ROW, exchange_rate_effective: null, spread: null, operation_cost: null, financial_operation_tax: null, exchange_rate: null }]);
    render(<Wrapper><Deposits /></Wrapper>);
    await waitFor(() => expect(screen.getByText(/Total BRL/)).toBeInTheDocument());
  });

  it("fills add form and saves with exchange_rate_effective and operation_cost", async () => {
    render(<Wrapper><Deposits /></Wrapper>);
    await waitFor(() => screen.getByText("Add Deposit"));
    fireEvent.click(screen.getByText("Add Deposit"));
    const dialog = await screen.findByRole("dialog");
    const getInput = (label: string) => within(dialog).getByRole("textbox", { name: new RegExp("^" + label) }) as HTMLInputElement;
    fireEvent.change(getInput("Amount Foreign"), { target: { value: "1000.00" } });
    fireEvent.blur(getInput("Amount Foreign"));
    fireEvent.change(getInput("Amount BRL"), { target: { value: "5000.00" } });
    fireEvent.blur(getInput("Amount BRL"));
    fireEvent.change(getInput("Exchange Rate"), { target: { value: "5.0000" } });
    fireEvent.blur(getInput("Exchange Rate"));
    fireEvent.change(getInput("Effective Exchange Rate"), { target: { value: "5.1234" } });
    fireEvent.blur(getInput("Effective Exchange Rate"));
    fireEvent.change(getInput("Operation Cost"), { target: { value: "10.50" } });
    fireEvent.blur(getInput("Operation Cost"));
    fireEvent.change(getInput("Financial Operation Tax"), { target: { value: "3.25" } });
    fireEvent.blur(getInput("Financial Operation Tax"));
    fireEvent.click(within(dialog).getByText("Save"));
    await waitFor(() => expect(mockCreateDeposit).toHaveBeenCalled());
    const payload = mockCreateDeposit.mock.calls[0][0];
    expect(payload.exchange_rate_effective).toBe(5.1234);
    expect(payload.operation_cost).toBe(10.5);
    expect(payload.financial_operation_tax).toBe(3.25);
  });

  it("saves with null optional fields when empty", async () => {
    render(<Wrapper><Deposits /></Wrapper>);
    await waitFor(() => screen.getByText("Add Deposit"));
    fireEvent.click(screen.getByText("Add Deposit"));
    const dialog = await screen.findByRole("dialog");
    const getInput = (label: string) => within(dialog).getByRole("textbox", { name: new RegExp("^" + label) }) as HTMLInputElement;
    fireEvent.change(getInput("Amount Foreign"), { target: { value: "1000.00" } });
    fireEvent.blur(getInput("Amount Foreign"));
    fireEvent.change(getInput("Amount BRL"), { target: { value: "5000.00" } });
    fireEvent.blur(getInput("Amount BRL"));
    fireEvent.click(within(dialog).getByText("Save"));
    await waitFor(() => expect(mockCreateDeposit).toHaveBeenCalled());
    const payload = mockCreateDeposit.mock.calls[0][0];
    expect(payload.exchange_rate_effective).toBeNull();
    expect(payload.operation_cost).toBeNull();
    expect(payload.financial_operation_tax).toBeNull();
  });

  it("renders datagrid with Financial Oper. Tax column", async () => {
    render(<Wrapper><Deposits /></Wrapper>);
    await waitFor(() => expect(screen.getByTitle("Show extra columns")).toBeInTheDocument());
    fireEvent.click(screen.getByTitle("Show extra columns"));
    expect(screen.getByText("Financial Oper. Tax")).toBeInTheDocument();
  });

  it("toggles extra columns on button click", async () => {
    render(<Wrapper><Deposits /></Wrapper>);
    await waitFor(() => expect(screen.getByTitle("Show extra columns")).toBeInTheDocument());
    expect(screen.queryByText("Financial Oper. Tax")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTitle("Show extra columns"));
    expect(screen.getByText("Financial Oper. Tax")).toBeInTheDocument();
    fireEvent.click(screen.getByTitle("Hide extra columns"));
    expect(screen.queryByText("Financial Oper. Tax")).not.toBeInTheDocument();
  });

  it("renders Transaction Statement icon for row with has_transaction_file=true", async () => {
    render(<Wrapper><Deposits /></Wrapper>);
    await waitFor(() => expect(mockListDeposits).toHaveBeenCalled());
    expect(await screen.findByTitle("Transaction Statement")).toBeInTheDocument();
  });

  it("shows Transaction Statement upload button in dialog", async () => {
    render(<Wrapper><Deposits /></Wrapper>);
    await waitFor(() => screen.getByText("Add Deposit"));
    fireEvent.click(screen.getByText("Add Deposit"));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Upload Transaction Statement")).toBeInTheDocument();
  });

  it("renders Conversion Statement icon for row with has_conversion_file=true", async () => {
    render(<Wrapper><Deposits /></Wrapper>);
    await waitFor(() => expect(mockListDeposits).toHaveBeenCalled());
    expect(await screen.findByTitle("Conversion Statement")).toBeInTheDocument();
  });

  it("shows Conversion Statement upload button in dialog", async () => {
    render(<Wrapper><Deposits /></Wrapper>);
    await waitFor(() => screen.getByText("Add Deposit"));
    fireEvent.click(screen.getByText("Add Deposit"));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Upload Conversion Statement")).toBeInTheDocument();
  });

  it("opens conversion file URL when Conversion Statement icon is clicked", async () => {
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
    render(<Wrapper><Deposits /></Wrapper>);
    const icon = await screen.findByTitle("Conversion Statement");
    fireEvent.click(icon);
    expect(openSpy).toHaveBeenCalledWith(`/api/v1/deposits/${DEPOSIT_ROW.id}/file/conversion/`, "_blank");
    openSpy.mockRestore();
  });

  it("shows 'Current: Conversion Statement uploaded' indicator on edit", async () => {
    render(<Wrapper><Deposits /></Wrapper>);
    await waitFor(() => expect(mockListDeposits).toHaveBeenCalled());
    fireEvent.click(screen.getByTitle("Edit"));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Current: Conversion Statement uploaded")).toBeInTheDocument();
  });

  it("submits uploaded conversion file to createDeposit", async () => {
    mockListDeposits.mockResolvedValue([]);
    render(<Wrapper><Deposits /></Wrapper>);
    await waitFor(() => screen.getByText("Add Deposit"));
    fireEvent.click(screen.getByText("Add Deposit"));
    const dialog = await screen.findByRole("dialog");
    const uploadBtn = within(dialog).getByText("Upload Conversion Statement");
    const fileInput = uploadBtn.parentElement!.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], "conversion.png", { type: "image/png" });
    fireEvent.change(fileInput, { target: { files: [file] } });
    expect(within(dialog).getByText("conversion.png")).toBeInTheDocument();
    const amountForeign = within(dialog).getByRole("textbox", { name: /^Amount Foreign/ }) as HTMLInputElement;
    fireEvent.change(amountForeign, { target: { value: "100.00" } });
    fireEvent.blur(amountForeign);
    const amountBrl = within(dialog).getByRole("textbox", { name: /^Amount BRL/ }) as HTMLInputElement;
    fireEvent.change(amountBrl, { target: { value: "500.00" } });
    fireEvent.blur(amountBrl);
    fireEvent.click(within(dialog).getByText("Save"));
    await waitFor(() => expect(mockCreateDeposit).toHaveBeenCalled());
    const callArgs = mockCreateDeposit.mock.calls[0];
    expect(callArgs[4]).toBe(file);
  });

  it("deletes a deposit via deleteDeposit when confirmed", async () => {
    render(<Wrapper><Deposits /></Wrapper>);
    await waitFor(() => expect(mockListDeposits).toHaveBeenCalled());
    fireEvent.click(await screen.findByTitle("Delete"));
    const confirm = await screen.findByRole("dialog");
    fireEvent.click(within(confirm).getByText("Delete"));
    await waitFor(() => expect(mockDeleteDeposit).toHaveBeenCalledWith(DEPOSIT_ROW.id));
  });

  it("submits uploaded transaction file to createDeposit", async () => {
    mockListDeposits.mockResolvedValue([]);
    render(<Wrapper><Deposits /></Wrapper>);
    await waitFor(() => screen.getByText("Add Deposit"));
    fireEvent.click(screen.getByText("Add Deposit"));
    const dialog = await screen.findByRole("dialog");
    const uploadBtn = within(dialog).getByText("Upload Transaction Statement");
    const fileInput = uploadBtn.parentElement!.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File([new Uint8Array([0x25, 0x50, 0x44, 0x46])], "txn.pdf", { type: "application/pdf" });
    fireEvent.change(fileInput, { target: { files: [file] } });
    expect(within(dialog).getByText("txn.pdf")).toBeInTheDocument();
    const amountForeign = within(dialog).getByRole("textbox", { name: /^Amount Foreign/ }) as HTMLInputElement;
    fireEvent.change(amountForeign, { target: { value: "100.00" } });
    fireEvent.blur(amountForeign);
    const amountBrl = within(dialog).getByRole("textbox", { name: /^Amount BRL/ }) as HTMLInputElement;
    fireEvent.change(amountBrl, { target: { value: "500.00" } });
    fireEvent.blur(amountBrl);
    fireEvent.click(within(dialog).getByText("Save"));
    await waitFor(() => expect(mockCreateDeposit).toHaveBeenCalled());
    const callArgs = mockCreateDeposit.mock.calls[0];
    expect(callArgs[3]).toBe(file);
  });

  it("captures NFE upload selection in dialog", async () => {
    mockListDeposits.mockResolvedValue([]);
    render(<Wrapper><Deposits /></Wrapper>);
    await waitFor(() => screen.getByText("Add Deposit"));
    fireEvent.click(screen.getByText("Add Deposit"));
    const dialog = await screen.findByRole("dialog");
    const uploadBtn = within(dialog).getByText("Upload NFE");
    const fileInput = uploadBtn.parentElement!.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File([new Uint8Array([0x25, 0x50, 0x44, 0x46])], "nfe.pdf", { type: "application/pdf" });
    fireEvent.change(fileInput, { target: { files: [file] } });
    expect(within(dialog).getByText("nfe.pdf")).toBeInTheDocument();
  });

  it("captures Invoice upload selection in dialog", async () => {
    mockListDeposits.mockResolvedValue([]);
    render(<Wrapper><Deposits /></Wrapper>);
    await waitFor(() => screen.getByText("Add Deposit"));
    fireEvent.click(screen.getByText("Add Deposit"));
    const dialog = await screen.findByRole("dialog");
    const uploadBtn = within(dialog).getByText("Upload Invoice");
    const fileInput = uploadBtn.parentElement!.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File([new Uint8Array([0x25, 0x50, 0x44, 0x46])], "inv.pdf", { type: "application/pdf" });
    fireEvent.change(fileInput, { target: { files: [file] } });
    expect(within(dialog).getByText("inv.pdf")).toBeInTheDocument();
  });

  it("edits a deposit with period_end before period_start, shows helper text and blocks save", async () => {
    mockListDeposits.mockResolvedValue([{ ...DEPOSIT_ROW, period_start: "2025-12-27", period_end: "2025-12-21" }]);
    render(<Wrapper><Deposits /></Wrapper>);
    await waitFor(() => expect(mockListDeposits).toHaveBeenCalled());
    fireEvent.click(screen.getByTitle("Edit"));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByText("Save"));
    expect(mockCreateDeposit).not.toHaveBeenCalled();
    expect(within(dialog).getByText("Period end cannot be before period start")).toBeInTheDocument();
  });
});

// ==================== Transfers ====================

describe("Transfers page", () => {
  it("filters by bank code", async () => {
    render(<Wrapper><Transfers /></Wrapper>);
    await waitFor(() => expect(mockListTransfers).toHaveBeenCalled());
    fireEvent.mouseDown(screen.getAllByRole("combobox")[0]);
    fireEvent.click(await screen.findByRole("option", { name: "Santander" }));
    await waitFor(() => expect(mockListTransfers).toHaveBeenLastCalledWith(expect.objectContaining({ bank: "SANTANDER" })));
    expect(screen.getByRole("heading", { name: /^Transfers \(Santander\) \d{4}$/ })).toBeInTheDocument();
  });

  it("renders page with summary", async () => {
    render(<Wrapper><Transfers /></Wrapper>);
    await waitFor(() => expect(screen.getByText(/Total BRL/)).toBeInTheDocument());
    expect(mockListTransfers).toHaveBeenCalled();
  });

  it("opens add dialog and validates", async () => {
    render(<Wrapper><Transfers /></Wrapper>);
    await waitFor(() => screen.getByText("Add Transfer"));
    fireEvent.click(screen.getByText("Add Transfer"));
    expect(screen.getByText("Save")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Save"));
    expect(mockCreateTransfer).not.toHaveBeenCalled();
  });

  it("closes dialog on cancel", async () => {
    render(<Wrapper><Transfers /></Wrapper>);
    await waitFor(() => screen.getByText("Add Transfer"));
    fireEvent.click(screen.getByText("Add Transfer"));
    expect(screen.getByText("Save")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Cancel"));
    await waitFor(() => expect(screen.queryByText("Save")).not.toBeInTheDocument());
  });

  it("renders with empty data", async () => {
    mockListTransfers.mockResolvedValue([]);
    render(<Wrapper><Transfers /></Wrapper>);
    await waitFor(() => expect(screen.getByText("Add Transfer")).toBeInTheDocument());
  });

  it("renders Bank field label in dialog", async () => {
    render(<Wrapper><Transfers /></Wrapper>);
    await waitFor(() => screen.getByText("Add Transfer"));
    fireEvent.click(screen.getByText("Add Transfer"));
    const dialog = await screen.findByRole("dialog");
    await waitFor(() => expect(within(dialog).getAllByText("Bank").length).toBeGreaterThan(0));
  });

  it("opens edit dialog with prefilled form when Edit icon clicked", async () => {
    render(<Wrapper><Transfers /></Wrapper>);
    await waitFor(() => expect(mockListTransfers).toHaveBeenCalled());
    fireEvent.click(await screen.findByTitle("Edit"));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Save")).toBeInTheDocument();
  });

  it("saves a valid transfer via createTransfer", async () => {
    mockListTransfers.mockResolvedValue([]);
    render(<Wrapper><Transfers /></Wrapper>);
    await waitFor(() => screen.getByText("Add Transfer"));
    fireEvent.click(screen.getByText("Add Transfer"));
    const dialog = await screen.findByRole("dialog");
    const amount = within(dialog).getByRole("textbox", { name: /Amount BRL/ }) as HTMLInputElement;
    fireEvent.change(amount, { target: { value: "1234.56" } });
    fireEvent.blur(amount);
    fireEvent.click(within(dialog).getByText("Save"));
    await waitFor(() => expect(mockCreateTransfer).toHaveBeenCalled());
  });

  it("deletes a transfer via deleteTransfer when confirmed", async () => {
    render(<Wrapper><Transfers /></Wrapper>);
    await waitFor(() => expect(mockListTransfers).toHaveBeenCalled());
    fireEvent.click(await screen.findByTitle("Delete"));
    const confirm = await screen.findByRole("dialog");
    fireEvent.click(within(confirm).getByText("Delete"));
    await waitFor(() => expect(mockDeleteTransfer).toHaveBeenCalledWith(TRANSFER_ROW.id));
  });
});

// ==================== NfeSamples ====================

describe("NfeSamples page", () => {
  it("renders page", async () => {
    render(<Wrapper><NfeSamples /></Wrapper>);
    await waitFor(() => expect(screen.getByText("Add NFE Sample")).toBeInTheDocument());
    expect(mockListNfeSamples).toHaveBeenCalled();
  });

  it("opens add dialog and validates", async () => {
    render(<Wrapper><NfeSamples /></Wrapper>);
    await waitFor(() => screen.getByText("Add NFE Sample"));
    fireEvent.click(screen.getByText("Add NFE Sample"));
    expect(screen.getByText("Save")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Save"));
    expect(mockCreateNfeSample).not.toHaveBeenCalled();
  });

  it("closes dialog on cancel", async () => {
    render(<Wrapper><NfeSamples /></Wrapper>);
    await waitFor(() => screen.getByText("Add NFE Sample"));
    fireEvent.click(screen.getByText("Add NFE Sample"));
    expect(screen.getByText("Save")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Cancel"));
    await waitFor(() => expect(screen.queryByText("Save")).not.toBeInTheDocument());
  });

  it("renders with empty data", async () => {
    mockListNfeSamples.mockResolvedValue([]);
    render(<Wrapper><NfeSamples /></Wrapper>);
    await waitFor(() => expect(screen.getByText("Add NFE Sample")).toBeInTheDocument());
  });
});

// ==================== Dashboard ====================

describe("Dashboard page", () => {
  it("renders with PTAX data", async () => {
    render(<Wrapper><Dashboard /></Wrapper>);
    await waitFor(() => expect(screen.getByText(/Dashboard/)).toBeInTheDocument());
    expect(screen.getByText(/PTAX/)).toBeInTheDocument();
    expect(screen.getByText(/5\.70/)).toBeInTheDocument();
  });

  it("renders recent activity", async () => {
    render(<Wrapper><Dashboard /></Wrapper>);
    await waitFor(() => expect(screen.getByText(/Deel INV-001/)).toBeInTheDocument());
  });

  it("renders without ptax data", async () => {
    mockGetDashboard.mockResolvedValue({
      ...DASHBOARD_DATA,
      ptax_compra: null, ptax_venda: null, ptax_data_hora: null,
    });
    render(<Wrapper><Dashboard /></Wrapper>);
    await waitFor(() => expect(screen.getByText(/Dashboard/)).toBeInTheDocument());
  });

  it("renders with month filter active (pie chart mode)", async () => {
    mockGetDashboard.mockResolvedValue({ ...DASHBOARD_DATA, month: 1 });
    render(<Wrapper><Dashboard /></Wrapper>);
    await waitFor(() => expect(screen.getByText(/Dashboard/)).toBeInTheDocument());
  });

  it("shows the dash in the title only when a month is selected", async () => {
    render(<Wrapper><Dashboard /></Wrapper>);
    expect(await screen.findByRole("heading", { name: /^Dashboard \d{4}$/ })).toBeInTheDocument();
    fireEvent.mouseDown(screen.getAllByRole("combobox")[2]);
    fireEvent.click(await screen.findByRole("option", { name: "All" }));
    expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
    fireEvent.mouseDown(screen.getAllByRole("combobox")[2]);
    fireEvent.click(await screen.findByRole("option", { name: String(new Date().getFullYear()) }));
    fireEvent.mouseDown(screen.getAllByRole("combobox")[1]);
    fireEvent.click(await screen.findByRole("option", { name: "Jan" }));
    expect(await screen.findByRole("heading", { name: /^Dashboard — Jan \d{4}$/ })).toBeInTheDocument();
  });

  it("clicks refresh button", async () => {
    render(<Wrapper><Dashboard /></Wrapper>);
    await waitFor(() => screen.getByText(/Dashboard/));
    const refreshBtn = screen.getByTestId("RefreshIcon").closest("button")!;
    fireEvent.click(refreshBtn);
    await waitFor(() => expect(mockGetDashboard).toHaveBeenCalledTimes(2));
  });

  it("renders with empty monthly data", async () => {
    mockGetDashboard.mockResolvedValue({ ...DASHBOARD_DATA, monthly: [], recent_activity: [] });
    render(<Wrapper><Dashboard /></Wrapper>);
    await waitFor(() => expect(screen.getByText(/Dashboard/)).toBeInTheDocument());
  });
});

// ==================== Personal ====================

const PERSONAL_DEPOSIT_ROWS = [
  {
    id: "t1", deposit_date: "2026-01-10", deposit_time: "15:39:39", source: null, source_code: "COMPANY_TRANSFER", source_label: "Santander", bank: "b1",
    companies: ["co1"], company_label: "Deel", invoice_number: "2026-1", currency_code: "BRL",
    amount: 700, description: "", has_deposit_file: true, from_transfer: true,
    created_by: "admin", created_at: "2026-01-10", updated_at: "2026-01-10",
  },
  {
    id: "pd1", deposit_date: "2026-01-03", deposit_time: null, source: "so1", source_code: "OTHER", source_label: "Other",
    companies: [], company_label: "", invoice_number: "", currency_code: "BRL",
    amount: 50, description: "Refund", has_deposit_file: true, from_transfer: false,
    created_by: "admin", created_at: "2026-01-03", updated_at: "2026-01-03",
  },
];

describe("Personal pages", () => {
  beforeEach(() => {
    mockListExpenseCategories.mockImplementation((scope?: string) => Promise.resolve(scope === "PERSONAL" ? PERSONAL_CATEGORIES : COMPANY_CATEGORIES));
    mockListPersonalDeposits.mockResolvedValue(PERSONAL_DEPOSIT_ROWS);
    mockGetPersonalDashboard.mockResolvedValue({
      year: 2026, month: null,
      summary: { total_deposits_brl: 750, total_expenses_brl: 100 },
      monthly: [{ month: 1, deposits_brl: 750, expenses_brl: 100 }],
      recent_activity: [{ type: "deposit", description: "Santander", amount_brl: 700, date: "2026-01-10" }],
    });
  });

  it("uses the personal tables on the personal expenses page", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    render(<Wrapper><Expenses scope="PERSONAL" /></Wrapper>);
    expect(screen.getByText(/Personal Expenses/)).toBeInTheDocument();
    await waitFor(() => expect(mockListExpenses).toHaveBeenCalledWith(expect.anything(), "PERSONAL"));
    expect(mockListExpenseCategories).toHaveBeenCalledWith("PERSONAL");
    fireEvent.click((await screen.findAllByTitle("Receipt"))[0]);
    expect(open).toHaveBeenCalledWith("/api/v1/personal/expenses/e1/file/receipt/", "_blank");
    fireEvent.click(screen.getByTitle("Delete"));
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(mockDeleteExpense).toHaveBeenCalledWith("e1", "PERSONAL"));
    open.mockRestore();
  });

  it("uses the company tables on the expenses page", async () => {
    render(<Wrapper><Expenses /></Wrapper>);
    await waitFor(() => expect(mockListExpenses).toHaveBeenCalledWith(expect.anything(), "COMPANY"));
  });

  it("shows transfers as deposits", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    render(<Wrapper><PersonalDeposits /></Wrapper>);
    expect(await screen.findAllByTitle("Receipt")).toHaveLength(2);
    expect(screen.getAllByTitle("Edit")).toHaveLength(2);
    expect(screen.getAllByTitle("Delete")).toHaveLength(2);
    for (const button of screen.getAllByTitle("Receipt")) fireEvent.click(button);
    expect(open.mock.calls.map((c) => c[0])).toEqual(["/api/v1/transfers/t1/file/", "/api/v1/personal/deposits/pd1/file/"]);
    open.mockRestore();
  });

  it("filters personal deposits by company transfers", async () => {
    render(<Wrapper><PersonalDeposits /></Wrapper>);
    await screen.findAllByTitle("Receipt");
    fireEvent.mouseDown(screen.getAllByRole("combobox")[0]);
    fireEvent.click(await screen.findByRole("option", { name: "Company Account" }));
    await waitFor(() => expect(mockListPersonalDeposits).toHaveBeenLastCalledWith(expect.objectContaining({ source: "COMPANY_TRANSFER" })));
    expect(screen.getByRole("heading", { name: /^Personal Deposits \(Company Account\) \d{4}$/ })).toBeInTheDocument();
  });

  it("creates, edits and deletes a personal deposit", async () => {
    render(<Wrapper><PersonalDeposits /></Wrapper>);
    fireEvent.click(await screen.findByText("Add Deposit"));
    const amount = within(await screen.findByRole("dialog")).getByRole("textbox", { name: /^Amount BRL/ });
    fireEvent.change(amount, { target: { value: "50.00" } });
    fireEvent.blur(amount);
    fireEvent.click(screen.getByText("Save"));
    await waitFor(() => expect(mockCreatePersonalDeposit).toHaveBeenCalledWith(expect.objectContaining({ source: "so1", amount: 50 }), undefined));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    fireEvent.click(screen.getAllByTitle("Edit")[1]);
    expect(within(await screen.findByRole("dialog")).getByText(/Current: Receipt uploaded/)).toBeInTheDocument();
    fireEvent.click(screen.getByText("Save"));
    await waitFor(() => expect(mockUpdatePersonalDeposit).toHaveBeenCalledWith("pd1", expect.objectContaining({ description: "Refund" }), undefined));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    fireEvent.click(screen.getAllByTitle("Delete")[1]);
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(mockDeletePersonalDeposit).toHaveBeenCalledWith("pd1"));
  });

  it("creates a transfer when adding a company account deposit", async () => {
    mockCreateTransfer.mockClear();
    mockCreatePersonalDeposit.mockClear();
    render(<Wrapper><PersonalDeposits /></Wrapper>);
    await screen.findAllByTitle("Receipt");
    fireEvent.click(screen.getByText("Add Deposit"));
    const dialog = within(await screen.findByRole("dialog"));
    expect(dialog.queryByRole("combobox", { name: /^Bank/ })).not.toBeInTheDocument();
    fireEvent.mouseDown(dialog.getAllByRole("combobox")[0]);
    fireEvent.click(await screen.findByRole("option", { name: "Company Account" }));
    expect(dialog.getAllByText(/^Bank/).length).toBeGreaterThan(0);
    const amount = dialog.getByRole("textbox", { name: /^Amount BRL/ });
    fireEvent.change(amount, { target: { value: "80.00" } });
    fireEvent.blur(amount);
    fireEvent.click(dialog.getByText("Save"));
    await waitFor(() => expect(mockCreateTransfer).toHaveBeenCalledWith(expect.objectContaining({ amount_brl: 80, bank: "b1" }), undefined));
    expect(mockCreatePersonalDeposit).not.toHaveBeenCalled();
  });

  it("deletes the transfer when deleting a personal account deposit", async () => {
    mockDeleteTransfer.mockClear();
    mockDeletePersonalDeposit.mockClear();
    render(<Wrapper><PersonalDeposits /></Wrapper>);
    fireEvent.click((await screen.findAllByTitle("Delete"))[0]);
    const dialog = within(await screen.findByRole("dialog"));
    expect(dialog.getByText(/also delete it from the company transfers/)).toBeInTheDocument();
    fireEvent.click(dialog.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(mockDeleteTransfer).toHaveBeenCalledWith("t1"));
    expect(mockDeletePersonalDeposit).not.toHaveBeenCalled();
  });

  it("updates the transfer when editing a personal account deposit", async () => {
    render(<Wrapper><PersonalDeposits /></Wrapper>);
    fireEvent.click((await screen.findAllByTitle("Edit"))[0]);
    const dialog = within(await screen.findByRole("dialog"));
    fireEvent.change(dialog.getByRole("textbox", { name: "Invoice" }), { target: { value: "2026-2" } });
    fireEvent.click(screen.getByText("Save"));
    await waitFor(() => expect(mockUpdateTransfer).toHaveBeenCalledWith("t1", {
      transfer_date: "2026-01-10", transfer_time: "15:39:39", bank: "b1", companies: ["co1"], invoice_number: "2026-2", amount_brl: 700, description: "",
    }, undefined));
    expect(mockUpdatePersonalDeposit).not.toHaveBeenCalled();
  });

  it.each([
    ["transfers", Transfers, ["Date", "Time", "Company", "Invoice", "Bank", "Currency", "Notes", "Amount", "Actions"]],
    ["personal deposits", PersonalDeposits, ["Date", "Time", "Source", "Company", "Invoice", "Currency", "Notes", "Amount", "Actions"]],
  ])("orders the %s columns", async (_name, Page, expected) => {
    render(<Wrapper><Page /></Wrapper>);
    const headers = (await screen.findAllByRole("columnheader")).map((h) => h.textContent);
    expect(headers).toEqual(expected.slice(0, headers.length));
    expect(headers.length).toBeGreaterThan(2);
  });

  it("shows personal totals without a balance", async () => {
    render(<Wrapper><PersonalDashboard /></Wrapper>);
    expect(await screen.findByText("Total Deposits")).toBeInTheDocument();
    expect(screen.getByText("R$ 750.00")).toBeInTheDocument();
    expect(screen.getByText("Santander — R$ 700.00")).toBeInTheDocument();
    expect(screen.queryByText("Net Balance")).not.toBeInTheDocument();
  });

  it("switches the personal overview to a pie chart when a month is selected", async () => {
    render(<Wrapper><PersonalDashboard /></Wrapper>);
    await screen.findByText("Total Deposits");
    expect(screen.queryByText(/^Type/)).not.toBeInTheDocument();
    fireEvent.mouseDown(screen.getAllByRole("combobox")[0]);
    fireEvent.click(await screen.findByRole("option", { name: "Jan" }));
    const table = (await screen.findByText(/^Type/)).closest("table")!;
    expect(within(table).getByRole("button", { name: "Deposits" })).toBeInTheDocument();
    expect(within(table).getByRole("button", { name: "Expenses" })).toBeInTheDocument();
    expect(within(table).getByText("R$ 750.00")).toBeInTheDocument();
  });

  it("shows only company data on the company dashboard", async () => {
    render(<Wrapper><Dashboard /></Wrapper>);
    expect(await screen.findByText("Net Balance")).toBeInTheDocument();
    expect(mockListPersonalDeposits).not.toHaveBeenCalled();
  });
});

// ==================== Login ====================

describe("Login page", () => {
  it("renders login form", () => {
    render(<Wrapper><Login /></Wrapper>);
    expect(screen.getByText("Finances")).toBeInTheDocument();
    expect(screen.getByText("Login")).toBeInTheDocument();
  });

  it("submits login form successfully", async () => {
    mockLogin.mockResolvedValueOnce(undefined);
    render(<Wrapper><Login /></Wrapper>);
    fireEvent.change(screen.getByLabelText(/username/i), { target: { value: "admin" } });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: "pass123" } });
    fireEvent.click(screen.getByText("Login"));
    await waitFor(() => expect(mockLogin).toHaveBeenCalledWith("admin", "pass123"));
  });

  it("shows error on failed login", async () => {
    mockLogin.mockRejectedValueOnce(new Error("bad"));
    render(<Wrapper><Login /></Wrapper>);
    fireEvent.change(screen.getByLabelText(/username/i), { target: { value: "bad" } });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: "wrong" } });
    fireEvent.click(screen.getByText("Login"));
    await waitFor(() => expect(screen.getByText("Invalid username or password")).toBeInTheDocument());
  });

  it("tells the user when login attempts are limited", async () => {
    mockLogin.mockRejectedValueOnce(Object.assign(new Error("limited"), { isAxiosError: true, response: { status: 429 } }));
    render(<Wrapper><Login /></Wrapper>);
    fireEvent.change(screen.getByLabelText(/username/i), { target: { value: "admin" } });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: "wrong" } });
    fireEvent.click(screen.getByText("Login"));
    expect(await screen.findByText(/Too many attempts/)).toBeInTheDocument();
  });

  it("toggles remember me", () => {
    render(<Wrapper><Login /></Wrapper>);
    const checkbox = screen.getByRole("checkbox") as HTMLInputElement;
    expect(checkbox.checked).toBe(false);
    fireEvent.click(checkbox);
    expect(checkbox.checked).toBe(true);
  });
});
