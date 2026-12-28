from core.models import (
    Bank,
    Company,
    Currency,
    Deposit,
    Expense,
    ExpenseCategory,
    ExpenseSubCategory,
    NfeSample,
    PersonalDeposit,
    PersonalDepositSource,
    PersonalExpense,
    PersonalExpenseCategory,
    PersonalExpenseSubCategory,
    Transfer,
)
from django.contrib import admin

LOOKUP_SEARCH_FIELDS = ("code__unaccent__icontains", "label__unaccent__icontains")


@admin.register(ExpenseCategory, PersonalExpenseCategory)
class ExpenseCategoryAdmin(admin.ModelAdmin):
    list_display = ("code", "label")
    search_fields = LOOKUP_SEARCH_FIELDS


@admin.register(ExpenseSubCategory, PersonalExpenseSubCategory)
class ExpenseSubCategoryAdmin(admin.ModelAdmin):
    list_display = ("parent", "code", "label")
    list_filter = ("parent",)
    search_fields = LOOKUP_SEARCH_FIELDS


@admin.register(Currency)
class CurrencyAdmin(admin.ModelAdmin):
    list_display = ("code", "label", "symbol")
    search_fields = LOOKUP_SEARCH_FIELDS


@admin.register(Bank, PersonalDepositSource)
class BankAdmin(admin.ModelAdmin):
    list_display = ("code", "label")
    search_fields = LOOKUP_SEARCH_FIELDS


@admin.register(Company)
class CompanyAdmin(admin.ModelAdmin):
    list_display = ("code", "label")
    search_fields = LOOKUP_SEARCH_FIELDS


@admin.register(Expense, PersonalExpense)
class ExpenseAdmin(admin.ModelAdmin):
    list_display = ("expense_date", "category", "sub_category", "amount", "created_by", "created_at")
    list_filter = ("category", "sub_category")


@admin.register(Deposit)
class DepositAdmin(admin.ModelAdmin):
    list_display = (
        "invoice_number",
        "deposit_date",
        "company",
        "currency",
        "amount_foreign",
        "amount_brl",
        "created_at",
    )
    list_filter = ("company", "currency")


@admin.register(Transfer)
class TransferAdmin(admin.ModelAdmin):
    list_display = ("bank", "transfer_date", "amount_brl", "created_at")
    list_filter = ("bank",)


@admin.register(NfeSample)
class NfeSampleAdmin(admin.ModelAdmin):
    list_display = ("description", "created_by", "created_at")
    search_fields = ("description__unaccent__icontains", "body__unaccent__icontains")


@admin.register(PersonalDeposit)
class PersonalDepositAdmin(admin.ModelAdmin):
    list_display = ("deposit_date", "source", "amount", "created_by", "created_at")
    list_filter = ("source",)
