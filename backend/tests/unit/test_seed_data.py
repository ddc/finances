import pytest
from core.models import (
    ExpenseCategory,
    ExpenseSubCategory,
    PersonalDepositSource,
    PersonalExpenseCategory,
    PersonalExpenseSubCategory,
)
from django.conf import settings
from django.core.management import call_command

pytestmark = pytest.mark.django_db

PERSONAL = ("SEED_PERSONAL_CATEGORIES", "SEED_PERSONAL_SUB_CATEGORIES", "SEED_PERSONAL_DEPOSIT_SOURCES")


@pytest.fixture
def seed_env(monkeypatch):
    monkeypatch.setattr(settings.ENV, "SEED_CATEGORIES", "TAXES:Taxes")
    monkeypatch.setattr(settings.ENV, "SEED_SUB_CATEGORIES", "TAXES:TFE:TFE")
    for name in PERSONAL:
        monkeypatch.setattr(settings.ENV, name, "")
    return monkeypatch


class TestSeedPersonal:
    def test_empty_by_default(self, seed_env):
        assert all(type(settings.ENV).model_fields[name].default == "" for name in PERSONAL)
        call_command("seed_data")
        assert ExpenseSubCategory.objects.get().parent == ExpenseCategory.objects.get()
        assert not PersonalExpenseCategory.objects.exists()
        assert not PersonalDepositSource.objects.exists()

    def test_same_codes_stay_separate(self, seed_env, capsys):
        seed_env.setattr(settings.ENV, "SEED_PERSONAL_CATEGORIES", "TAXES:My Taxes,HOUSING:Housing")
        seed_env.setattr(settings.ENV, "SEED_PERSONAL_SUB_CATEGORIES", "HOUSING:RENT:Rent,MISSING:X:X")
        seed_env.setattr(settings.ENV, "SEED_PERSONAL_DEPOSIT_SOURCES", "OTHER:Other")
        call_command("seed_data")
        call_command("seed_data")
        assert ExpenseCategory.objects.get().label == "Taxes"
        assert PersonalExpenseCategory.objects.get(code="TAXES").label == "My Taxes"
        assert PersonalExpenseSubCategory.objects.get().parent.code == "HOUSING"
        assert PersonalDepositSource.objects.get().code == "OTHER"
        assert "unknown parent): MISSING" in capsys.readouterr().out
