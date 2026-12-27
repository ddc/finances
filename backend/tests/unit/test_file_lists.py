import pytest
from core.models import Deposit, Expense, Transfer
from datetime import date
from decimal import Decimal
from django.db import connection
from django.test.utils import CaptureQueriesContext
from unittest.mock import patch

pytestmark = pytest.mark.django_db


@pytest.fixture
def records(admin_user, expense_category, deposit, bank):
    Deposit.objects.filter(pk=deposit.pk).update(nfe_file=b"%PDF nfe", invoice_file=b"")
    Expense.objects.create(
        expense_date=date(2026, 1, 5),
        category=expense_category,
        amount=Decimal("10"),
        payment_file=b"%PDF payment",
        created_by=admin_user,
    )
    Transfer.objects.create(
        transfer_date=date(2026, 1, 2),
        bank=bank,
        amount_brl=Decimal("5"),
        transfer_file=b"%PDF transfer",
        created_by=admin_user,
    )


def _selected_columns(queries):
    return " ".join(q["sql"].split(" FROM ")[0] for q in queries if q["sql"].startswith("SELECT"))


class TestFileLists:
    @pytest.mark.parametrize(
        ("path", "model", "present"),
        [
            ("expenses", Expense, {"payment_file"}),
            ("deposits", Deposit, {"nfe_file"}),
            ("transfers", Transfer, {"transfer_file"}),
        ],
    )
    def test_list_reports_flags_without_reading_contents(self, admin_client, records, path, model, present):
        with CaptureQueriesContext(connection) as queries:
            response = admin_client.get(f"/api/v1/{path}/")
        row = response.data[0]
        assert {f for f in model.FILE_FIELDS if row["has_" + f]} == present
        columns = _selected_columns(queries)
        for field in model.FILE_FIELDS:
            assert f'"{field}",' not in columns

    @patch("core.views.get_ptax_rate", return_value=None)
    def test_dashboard_does_not_read_contents(self, _ptax, admin_client, records):
        with CaptureQueriesContext(connection) as queries:
            response = admin_client.get("/api/v1/dashboard/")
        assert len(response.data["recent_activity"]) == 3
        assert '_file"' not in _selected_columns(queries)
