import pytest
from core.services.dashboard import get_dashboard_data, get_personal_dashboard_data
from core.services.ptax import get_ptax_rate
from datetime import date, time
from decimal import Decimal
from django.contrib.auth.models import User
from tests.conftest import TEST_USER_PASSWORD
from unittest.mock import MagicMock, patch
lazy from core.models import (
    Bank,
    Company,
    Currency,
    Deposit,
    Expense,
    ExpenseCategory,
    PersonalDeposit,
    PersonalDepositSource,
    PersonalExpense,
    PersonalExpenseCategory,
    Transfer,
)
lazy from core.services import ptax

pytestmark = pytest.mark.django_db


class TestPtaxService:
    @staticmethod
    def setup_method():

        ptax._cache.clear()

    @patch("core.services.ptax.requests.get")
    def test_get_ptax_rate_success(self, mock_get):
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {"value": [{"cotacaoCompra": 5.2353, "cotacaoVenda": 5.2359}]}
        mock_get.return_value = mock_response
        result = get_ptax_rate()
        assert result["compra"] == Decimal("5.2353")
        assert result["venda"] == Decimal("5.2359")

    @patch("core.services.ptax.requests.get")
    def test_get_ptax_rate_api_error(self, mock_get):
        mock_get.side_effect = Exception("Connection error")
        result = get_ptax_rate()
        assert result is None

    @patch("core.services.ptax.requests.get")
    def test_get_ptax_rate_empty_response(self, mock_get):
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {"value": []}
        mock_get.return_value = mock_response
        result = get_ptax_rate()
        assert result is None


class TestDashboardService:
    def test_dashboard_data_empty(self):
        data = get_dashboard_data(2026)
        assert data["year"] == 2026
        assert data["summary"]["total_income_brl"] == Decimal("0")
        assert data["summary"]["total_expenses_brl"] == Decimal("0")
        assert data["monthly"] == []
        assert data["recent_activity"] == []

    def test_dashboard_data_with_records(self):

        user = User.objects.create_user(username="testuser", password=TEST_USER_PASSWORD)
        cat = ExpenseCategory.objects.create(code="TAXES", label="Taxes")
        curr = Currency.objects.create(code="USD", label="US Dollar", symbol="$")
        comp = Company.objects.create(code="TESTCOMPANY", label="TestCompany")
        Expense.objects.create(expense_date=date(2026, 1, 5), category=cat, amount=Decimal("4380.59"), created_by=user)
        Deposit.objects.create(
            deposit_date=date(2026, 1, 2),
            company=comp,
            invoice_number="INV-001",
            currency=curr,
            amount_foreign=Decimal("1115.00"),
            amount_brl=Decimal("5894.49"),
            created_by=user,
        )
        data = get_dashboard_data(2026)
        assert data["summary"]["total_income_brl"] == Decimal("5894.49")
        assert data["summary"]["total_expenses_brl"] == Decimal("4380.59")
        assert len(data["recent_activity"]) == 2

    def test_personal_dashboard_counts_transfers_as_deposits(self):
        user = User.objects.create_user(username="testuser", password=TEST_USER_PASSWORD)
        category = PersonalExpenseCategory.objects.create(code="HOUSING", label="Housing")
        source = PersonalDepositSource.objects.create(code="OTHER", label="Other")
        bank = Bank.objects.create(code="TESTBANK", label="TestBank")
        company_category = ExpenseCategory.objects.create(code="TAXES", label="Taxes")
        Expense.objects.create(
            expense_date=date(2026, 1, 5), category=company_category, amount=Decimal("100"), created_by=user
        )
        PersonalExpense.objects.create(
            expense_date=date(2026, 1, 5), category=category, amount=Decimal("30"), created_by=user
        )
        PersonalDeposit.objects.create(
            deposit_date=date(2026, 1, 3), source=source, amount=Decimal("50"), created_by=user
        )
        Transfer.objects.create(transfer_date=date(2026, 1, 4), bank=bank, amount_brl=Decimal("700"), created_by=user)
        Transfer.objects.create(transfer_date=date(2025, 1, 4), bank=bank, amount_brl=Decimal("9"), created_by=user)

        personal = get_personal_dashboard_data(2026, month=1)

        assert personal["summary"] == {"total_deposits_brl": Decimal("750"), "total_expenses_brl": Decimal("30")}
        assert personal["monthly"] == [{"month": 1, "deposits_brl": Decimal("750"), "expenses_brl": Decimal("30")}]
        assert [a["description"] for a in personal["recent_activity"]] == ["Housing", "TestBank", "Other"]
        assert get_dashboard_data(2026)["summary"]["total_expenses_brl"] == Decimal("100")

    def test_recent_activity_sorts_same_day_entries_by_time(self):
        user = User.objects.create_user(username="testuser", password=TEST_USER_PASSWORD)
        source = PersonalDepositSource.objects.create(code="OTHER", label="Other")
        day = date(2026, 1, 4)
        for label, transfer_time in (("Morning", time(9)), ("Untimed", None), ("Evening", time(20))):
            bank = Bank.objects.create(code=label.upper(), label=label)
            Transfer.objects.create(
                transfer_date=day, transfer_time=transfer_time, bank=bank, amount_brl=Decimal("1"), created_by=user
            )
        PersonalDeposit.objects.create(
            deposit_date=day, deposit_time=time(12), source=source, amount=Decimal("1"), created_by=user
        )

        company = get_dashboard_data(2026)["recent_activity"]
        personal = get_personal_dashboard_data(2026)["recent_activity"]

        assert [a["description"] for a in company] == ["Evening", "Morning", "Untimed"]
        assert [a["description"] for a in personal] == ["Evening", "Other", "Morning", "Untimed"]
        assert set(company[0]) == set(personal[0]) == {"type", "description", "amount_brl", "date"}

    def test_recent_activity_limit_keeps_timed_transfers(self):
        user = User.objects.create_user(username="testuser", password=TEST_USER_PASSWORD)
        bank = Bank.objects.create(code="UNTIMED", label="Untimed")
        timed = Bank.objects.create(code="TIMED", label="Timed")
        day = date(2026, 1, 4)
        for _ in range(30):
            Transfer.objects.create(transfer_date=day, bank=bank, amount_brl=Decimal("1"), created_by=user)
        Transfer.objects.create(
            transfer_date=day, transfer_time=time(8), bank=timed, amount_brl=Decimal("1"), created_by=user
        )

        assert get_dashboard_data(2026)["recent_activity"][0]["description"] == "Timed"
        assert get_personal_dashboard_data(2026)["recent_activity"][0]["description"] == "Timed"
