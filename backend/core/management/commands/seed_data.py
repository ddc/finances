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
from django.core.management.base import BaseCommand, CommandError


class Command(BaseCommand):
    help = "Create initial admin user and seed lookup tables"

    _LOG_LEVEL_MAP = {"success": "info", "warning": "warning", "error": "error", "info": "info"}

    def _log(self, msg, level="info"):
        style_fn = getattr(self.style, level.upper(), None)
        self.stdout.write(style_fn(msg) if style_fn else msg)
        log_level = self._LOG_LEVEL_MAP.get(level, "info")
        getattr(settings.LOG, log_level)(msg)

    def _seed_admin(self, env):
        admin, created = User.objects.get_or_create(
            username=env.ADMIN_USERNAME,
            defaults={"is_staff": True, "is_superuser": True},
        )
        if created:
            admin.set_password(env.ADMIN_PASSWORD)
            admin.save()
            self._log("Created admin user: " + env.ADMIN_USERNAME, "success")
        else:
            self._log("Admin user already exists", "warning")

    def _seed_labels(self, entries, model, name):
        for code, label in entries.items():
            _, created = model.objects.get_or_create(code=code, defaults={"label": label})
            if created:
                self._log("  Created " + name + ": " + code)

    def _seed_categories(self, categories, category_model, sub_category_model, name):
        for code, category in categories.items():
            parent, created = category_model.objects.get_or_create(code=code, defaults={"label": category.label})
            if created:
                self._log("  Created " + name + ": " + code)
            for sub_code, label in category.sub.items():
                _, created = sub_category_model.objects.get_or_create(
                    parent=parent, code=sub_code, defaults={"label": label}
                )
                if created:
                    self._log("  Created sub-category: " + code + "/" + sub_code)

    def _seed_currencies(self, currencies):
        for code, currency in currencies.items():
            _, created = Currency.objects.get_or_create(
                code=code, defaults={"label": currency.label, "symbol": currency.symbol}
            )
            if created:
                self._log("  Created currency: " + code)

    def handle(self, *args, **options):
        self._log("Running seed_data command")
        try:
            seed = load_seed_data(settings.SEED_FILE)
        except (OSError, ValueError) as e:
            raise CommandError(f"Cannot load seed file {settings.SEED_FILE}: {e}") from e
        self._seed_admin(settings.ENV)
        self._seed_categories(seed.categories, ExpenseCategory, ExpenseSubCategory, "category")
        self._seed_categories(
            seed.personal_categories, PersonalExpenseCategory, PersonalExpenseSubCategory, "personal category"
        )
        self._seed_labels(seed.personal_deposit_sources, PersonalDepositSource, "personal deposit source")
        self._seed_currencies(seed.currencies)
        self._seed_labels(seed.companies, Company, "company")
        self._seed_labels(seed.banks, Bank, "bank")
        self._log("Seed data loaded", "success")
