import io
import pytest
from core.models import (
    Company,
    PersonalDepositSource,
    PersonalExpenseCategory,
    PersonalExpenseSubCategory,
    Transfer,
)
from datetime import date, time
from decimal import Decimal

pytestmark = pytest.mark.django_db

BASE = "/api/v1/personal/"


@pytest.fixture
def category():
    return PersonalExpenseCategory.objects.create(code="HOUSING", label="Housing")


@pytest.fixture
def sub_category(category):
    return PersonalExpenseSubCategory.objects.create(parent=category, code="RENT", label="Rent")


@pytest.fixture
def source():
    return PersonalDepositSource.objects.create(code="OTHER", label="Other")


@pytest.fixture
def transfer(admin_user, bank):
    return Transfer.objects.create(
        transfer_date=date(2026, 1, 10),
        bank=bank,
        amount_brl=Decimal("700"),
        transfer_file=b"%PDF",
        created_by=admin_user,
    )


def _pdf(name):
    file = io.BytesIO(b"%PDF " + name.encode())
    file.name = name
    return file


class TestPersonalExpenses:
    def test_stored_apart_from_company(self, admin_client, category, sub_category):
        response = admin_client.post(
            BASE + "expenses/",
            {
                "expense_date": "2026-01-05",
                "category": str(category.id),
                "sub_category": str(sub_category.id),
                "amount": "900.00",
                "payment_file": _pdf("rent.pdf"),
            },
            format="multipart",
        )
        assert response.status_code == 201
        assert response.data["sub_category_code"] == "RENT"
        assert response.data["has_payment_file"] is True
        listed = admin_client.get(BASE + "expenses/?year=2026&category=HOUSING").data
        assert [row["id"] for row in listed] == [response.data["id"]]
        assert admin_client.get("/api/v1/expenses/").data == []
        file = admin_client.get(BASE + f"expenses/{response.data['id']}/file/payment/")
        assert file.content == b"%PDF rent.pdf"

    def test_company_category_rejected(self, admin_client, expense_category):
        payload = {"expense_date": "2026-01-05", "category": str(expense_category.id), "amount": "1"}
        assert admin_client.post(BASE + "expenses/", payload).status_code == 400

    def test_lookups(self, admin_client, expense_category, sub_category, source):
        assert [c["code"] for c in admin_client.get(BASE + "expense-categories/").data] == ["HOUSING"]
        assert [c["code"] for c in admin_client.get("/api/v1/expense-categories/").data] == ["TAXES"]
        rows = admin_client.get(BASE + "expense-sub-categories/?category=HOUSING").data
        assert [(s["parent_code"], s["code"]) for s in rows] == [("HOUSING", "RENT")]
        assert [s["code"] for s in admin_client.get(BASE + "deposit-sources/").data] == ["OTHER"]


class TestPersonalDeposits:
    def _create(self, client, source, **extra):
        payload = {"deposit_date": "2026-01-03", "source": str(source.id), "amount": "50.00", **extra}
        return client.post(BASE + "deposits/", payload, format="multipart")

    def test_list_includes_transfers(self, admin_client, source, transfer):
        created = self._create(admin_client, source, deposit_file=_pdf("in.pdf")).data
        rows = admin_client.get(BASE + "deposits/?year=2026&month=1").data
        assert [(r["id"], r["source_code"], r["from_transfer"], r["amount"], r["has_deposit_file"]) for r in rows] == [
            (created["id"], "OTHER", False, "50.00", True),
            (str(transfer.id), "COMPANY_TRANSFER", True, "700.00", True),
        ]
        assert admin_client.get(BASE + "deposits/?year=2025").data == []

    @pytest.mark.parametrize(("code", "expected"), [("OTHER", [False]), ("COMPANY_TRANSFER", [True])])
    def test_source_filter(self, admin_client, source, transfer, code, expected):
        self._create(admin_client, source)
        rows = admin_client.get(BASE + "deposits/?source=" + code).data
        assert [r["from_transfer"] for r in rows] == expected

    def test_list_reports_companies_invoice_and_currency(self, admin_client, source, transfer, company):
        transfer.companies.add(company, Company.objects.create(code="ACME", label="Acme"))
        Transfer.objects.filter(pk=transfer.pk).update(invoice_number="1 + 2")
        self._create(admin_client, source, companies=[str(company.id)], invoice_number="7")
        rows = admin_client.get(BASE + "deposits/").data
        assert [(r["company_label"], r["invoice_number"], r["currency_code"]) for r in rows] == [
            ("TestCompany", "7", "BRL"),
            ("Acme + TestCompany", "1 + 2", "BRL"),
        ]
        assert str(rows[1]["bank"]) == str(transfer.bank_id)

    def test_time_is_optional_and_can_be_cleared(self, admin_client, source):
        created = self._create(admin_client, source, deposit_time="15:39:39").data
        assert created["deposit_time"] == "15:39:39"
        assert self._create(admin_client, source).data["deposit_time"] is None
        payload = {"deposit_date": "2026-01-03", "source": str(source.id), "amount": "50.00", "deposit_time": ""}
        updated = admin_client.put(BASE + f"deposits/{created['id']}/", payload, format="multipart")
        assert updated.data["deposit_time"] is None

    def test_same_day_is_ordered_by_time(self, admin_client, source, transfer):
        Transfer.objects.filter(pk=transfer.pk).update(transfer_date=date(2026, 1, 3), transfer_time=time(10, 0))
        for value in ("18:30:00", "08:15:00"):
            self._create(admin_client, source, deposit_time=value)
        rows = admin_client.get(BASE + "deposits/").data
        assert [r["deposit_time"] for r in rows] == ["08:15:00", "10:00:00", "18:30:00"]

    def test_transfer_cannot_be_changed_here(self, admin_client, transfer):
        assert admin_client.delete(BASE + f"deposits/{transfer.id}/").status_code == 404
        assert Transfer.objects.count() == 1

    def test_update_download_and_delete(self, admin_client, source):
        pk = self._create(admin_client, source).data["id"]
        assert admin_client.get(BASE + f"deposits/{pk}/file/").status_code == 404
        payload = {
            "deposit_date": "2026-01-04",
            "source": str(source.id),
            "amount": "60",
            "deposit_file": _pdf("a.pdf"),
        }
        response = admin_client.put(BASE + f"deposits/{pk}/", payload, format="multipart")
        assert response.data["has_deposit_file"] is True
        assert admin_client.get(BASE + f"deposits/{pk}/file/").content == b"%PDF a.pdf"
        assert admin_client.delete(BASE + f"deposits/{pk}/").status_code == 204

    def test_viewer_cannot_create(self, viewer_client, source):
        assert self._create(viewer_client, source).status_code == 403


class TestPersonalDashboardView:
    def test_totals(self, admin_client, transfer):
        data = admin_client.get(BASE + "dashboard/?year=2026&month=1").data
        assert data["summary"]["total_deposits_brl"] == Decimal("700")
        assert admin_client.get(BASE + "dashboard/").data["year"] is None
