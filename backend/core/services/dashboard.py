from core.models import Currency, Deposit, Expense, PersonalDeposit, PersonalExpense, Transfer
from datetime import date, time
from decimal import Decimal
from django.conf import settings
from django.db.models import F, QuerySet, Sum
from django.db.models.functions import ExtractMonth
from typing import Any


def _latest_first(activity: list[tuple[date, time | None, dict[str, Any]]]) -> list[dict[str, Any]]:
    """Return the 30 newest entries, untimed ones last within each day."""
    ordered = sorted(activity, key=lambda entry: (entry[0], entry[1] or time.min), reverse=True)
    return [item for _, _, item in ordered[:30]]


def get_dashboard_data(year: int | None = None, month: int | None = None) -> dict[str, Any]:
    settings.LOG.debug("Building dashboard data: year=" + str(year) + ", month=" + str(month))
    deposit_qs = Deposit.objects.all()
    expense_qs = Expense.objects.all()
    transfer_qs = Transfer.objects.all()

    if year:
        deposit_qs = deposit_qs.filter(deposit_date__year=year)
        expense_qs = expense_qs.filter(expense_date__year=year)
        transfer_qs = transfer_qs.filter(transfer_date__year=year)

    if month:
        deposit_qs = deposit_qs.filter(deposit_date__month=month)
        expense_qs = expense_qs.filter(expense_date__month=month)
        transfer_qs = transfer_qs.filter(transfer_date__month=month)

    # Income per currency
    income_by_currency = {}
    for curr in Currency.objects.all():
        total = deposit_qs.filter(currency=curr).aggregate(total=Sum("amount_foreign"))["total"] or Decimal("0")
        income_by_currency[curr.code] = total

    total_income_brl = deposit_qs.aggregate(total=Sum("amount_brl"))["total"] or Decimal("0")
    total_expenses = expense_qs.aggregate(total=Sum("amount"))["total"] or Decimal("0")
    total_transferred = transfer_qs.aggregate(total=Sum("amount_brl"))["total"] or Decimal("0")

    monthly_income = (
        deposit_qs.annotate(month=ExtractMonth("deposit_date"))
        .values("month")
        .annotate(income_brl=Sum("amount_brl"), income_foreign=Sum("amount_foreign"))
        .order_by("month")
    )
    monthly_expenses = (
        expense_qs.annotate(month=ExtractMonth("expense_date"))
        .values("month")
        .annotate(expenses_brl=Sum("amount"))
        .order_by("month")
    )
    monthly_transferred = (
        transfer_qs.annotate(month=ExtractMonth("transfer_date"))
        .values("month")
        .annotate(transferred_brl=Sum("amount_brl"))
        .order_by("month")
    )

    months = {}
    for row in monthly_income:
        months.setdefault(row["month"], {})["income_brl"] = row["income_brl"]
        months.setdefault(row["month"], {})["income_foreign"] = row["income_foreign"]
    for row in monthly_expenses:
        months.setdefault(row["month"], {})["expenses_brl"] = row["expenses_brl"]
    for row in monthly_transferred:
        months.setdefault(row["month"], {})["transferred_brl"] = row["transferred_brl"]

    monthly = [
        {
            "month": m,
            "income_brl": data.get("income_brl", Decimal("0")),
            "income_foreign": data.get("income_foreign", Decimal("0")),
            "expenses_brl": data.get("expenses_brl", Decimal("0")),
            "transferred_brl": data.get("transferred_brl", Decimal("0")),
        }
        for m, data in sorted(months.items())
    ]

    recent_expenses = expense_qs.select_related("category").defer(*Expense.FILE_FIELDS).order_by("-expense_date")[:30]
    recent_deposits = deposit_qs.defer(*Deposit.FILE_FIELDS).order_by("-deposit_date")[:30]
    recent_transfers = (
        transfer_qs.select_related("bank")
        .defer(*Transfer.FILE_FIELDS)
        .order_by("-transfer_date", F("transfer_time").desc(nulls_last=True))[:30]
    )

    recent_activity = _latest_first(
        [
            *[
                (
                    e.expense_date,
                    None,
                    {
                        "type": "expense",
                        "description": e.category.label,
                        "amount_brl": e.amount,
                        "date": str(e.expense_date),
                    },
                )
                for e in recent_expenses
            ],
            *[
                (
                    d.deposit_date,
                    None,
                    {
                        "type": "deposit",
                        "description": d.invoice_number,
                        "amount_brl": d.amount_brl,
                        "date": str(d.deposit_date),
                    },
                )
                for d in recent_deposits
            ],
            *[
                (
                    t.transfer_date,
                    t.transfer_time,
                    {
                        "type": "transfer",
                        "description": t.bank.label,
                        "amount_brl": t.amount_brl,
                        "date": str(t.transfer_date),
                    },
                )
                for t in recent_transfers
            ],
        ]
    )

    settings.LOG.info(
        "Dashboard data: income_brl="
        + str(total_income_brl)
        + ", expenses="
        + str(total_expenses)
        + ", transferred="
        + str(total_transferred)
        + ", months="
        + str(len(monthly))
        + ", recent_activity="
        + str(len(recent_activity))
    )

    return {
        "year": year,
        "month": month,
        "summary": {
            "income_by_currency": income_by_currency,
            "total_income_brl": total_income_brl,
            "total_expenses_brl": total_expenses,
            "total_transferred_brl": total_transferred,
            "net_balance_brl": total_income_brl - total_expenses,
        },
        "monthly": monthly,
        "recent_activity": recent_activity,
    }


def _filter_period(qs: QuerySet, date_field: str, year: int | None, month: int | None) -> QuerySet:
    if year:
        qs = qs.filter(**{date_field + "__year": year})
    if month:
        qs = qs.filter(**{date_field + "__month": month})
    return qs


def get_personal_dashboard_data(year: int | None = None, month: int | None = None) -> dict[str, Any]:
    """Build personal totals, counting company transfers as deposits."""
    settings.LOG.debug("Building personal dashboard data: year=" + str(year) + ", month=" + str(month))
    sources = [
        ("deposit", PersonalDeposit, "deposit_date", "deposit_time", "amount", "source"),
        ("deposit", Transfer, "transfer_date", "transfer_time", "amount_brl", "bank"),
        ("expense", PersonalExpense, "expense_date", None, "amount", "category"),
    ]
    totals = {"deposit": Decimal("0"), "expense": Decimal("0")}
    months: dict[int, dict[str, Decimal]] = {}
    activity = []
    for kind, model, date_field, time_field, amount_field, label_field in sources:
        qs = _filter_period(model.objects.all(), date_field, year, month)
        rows = qs.annotate(month=ExtractMonth(date_field)).values("month").annotate(total=Sum(amount_field))
        for row in rows.order_by("month"):
            totals[kind] += row["total"]
            entry = months.setdefault(row["month"], {"deposit": Decimal("0"), "expense": Decimal("0")})
            entry[kind] += row["total"]
        ordering = ["-" + date_field, *([F(time_field).desc(nulls_last=True)] if time_field else [])]
        recent = qs.defer(*model.FILE_FIELDS).select_related(label_field).order_by(*ordering)[:30]
        activity += [
            (
                getattr(obj, date_field),
                getattr(obj, time_field) if time_field else None,
                {
                    "type": kind,
                    "description": getattr(obj, label_field).label,
                    "amount_brl": getattr(obj, amount_field),
                    "date": str(getattr(obj, date_field)),
                },
            )
            for obj in recent
        ]

    return {
        "year": year,
        "month": month,
        "summary": {"total_deposits_brl": totals["deposit"], "total_expenses_brl": totals["expense"]},
        "monthly": [
            {"month": m, "deposits_brl": data["deposit"], "expenses_brl": data["expense"]}
            for m, data in sorted(months.items())
        ],
        "recent_activity": _latest_first(activity),
    }
