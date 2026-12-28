import pytest
from core.constants.seed_settings import load_seed_data
from core.models import (
    Bank,
    Company,
    Currency,
    ExpenseCategory,
    ExpenseSubCategory,
    PersonalDepositSource,
    PersonalExpenseCategory,
    PersonalExpenseSubCategory,
)
from django.conf import settings
from django.contrib.auth.models import User
from django.core.management import call_command
from django.core.management.base import CommandError

pytestmark = pytest.mark.django_db

COMPANY_SEED = """
[categories.TAXES]
label = "Taxes"
sub = { TFE = "TFE" }
"""

PERSONAL_SEED = """
[personal_categories.TAXES]
label = "My Taxes"

[personal_categories.HOUSING]
label = "Housing"
[personal_categories.HOUSING.sub]
RENT = "Rent"

[personal_deposit_sources]
OTHER = "Other"
"""


@pytest.fixture
def seed_file(monkeypatch, tmp_path):
    path = tmp_path / "seed.toml"
    monkeypatch.setattr(settings, "SEED_FILE", path)
    return path


class TestSeedPersonal:
    def test_empty_by_default(self, seed_file):
        seed_file.write_text(COMPANY_SEED)
        call_command("seed_data")
        assert ExpenseSubCategory.objects.get().parent == ExpenseCategory.objects.get()
        assert not PersonalExpenseCategory.objects.exists()
        assert not PersonalDepositSource.objects.exists()

    def test_same_codes_stay_separate(self, seed_file):
        seed_file.write_text(COMPANY_SEED + PERSONAL_SEED)
        call_command("seed_data")
        call_command("seed_data")
        assert ExpenseCategory.objects.get().label == "Taxes"
        assert PersonalExpenseCategory.objects.get(code="TAXES").label == "My Taxes"
        assert PersonalExpenseSubCategory.objects.get().parent.code == "HOUSING"
        assert PersonalDepositSource.objects.get().code == "OTHER"


class TestSeedFile:
    def test_example_file(self, monkeypatch):
        example = settings.BASE_DIR.parent / "seed.example.toml"
        monkeypatch.setattr(settings, "SEED_FILE", example)
        call_command("seed_data")
        seed = load_seed_data(example)
        assert Currency.objects.get(code="EUR").symbol == "€"
        assert set(Bank.objects.values_list("code", flat=True)) == set(seed.banks)
        assert set(Company.objects.values_list("code", flat=True)) == set(seed.companies)

    def test_existing_rows_are_kept(self, seed_file):
        ExpenseCategory.objects.create(code="TAXES", label="Renamed")
        seed_file.write_text(COMPANY_SEED)
        call_command("seed_data")
        assert ExpenseCategory.objects.get().label == "Renamed"

    @pytest.mark.parametrize(
        "content",
        [None, "[banks", '[bankz]\nX = "X"', '[categories.TAXES]\nsub = { TFE = "TFE" }'],
        ids=["missing", "malformed", "unknown_section", "missing_label"],
    )
    def test_invalid_file(self, seed_file, content):
        if content is not None:
            seed_file.write_text(content)
        with pytest.raises(CommandError, match="Cannot load seed file"):
            call_command("seed_data")
        assert not User.objects.exists()
