import pytest
from core.models import Bank, ExpenseCategory, NfeSample
from django.contrib.auth.models import User
from django.core.management import call_command
from django.db import connection, connections
from django.db.utils import load_backend
from django.test import Client
from django.urls import reverse

pytestmark = [pytest.mark.django_db, pytest.mark.integration]


@pytest.fixture(scope="module", autouse=True)
def postgres_connection(postgres_container, django_db_setup, django_db_blocker):
    original = connections["default"]
    config = {
        **original.settings_dict,
        "ENGINE": "django.db.backends.postgresql",
        "NAME": postgres_container.dbname,
        "USER": postgres_container.username,
        "PASSWORD": postgres_container.password,
        "HOST": postgres_container.get_container_host_ip(),
        "PORT": postgres_container.get_exposed_port(5432),
    }
    with django_db_blocker.unblock():
        connections["default"] = load_backend(config["ENGINE"]).DatabaseWrapper(config, "default")
        try:
            call_command("migrate", verbosity=0)
            yield
        finally:
            connections["default"].close()
            connections["default"] = original


@pytest.fixture
def superuser():
    return User.objects.create(username="root", is_staff=True, is_superuser=True)


@pytest.fixture
def admin_site(superuser):
    client = Client()
    client.force_login(superuser)
    return client


class TestAdminSearch:
    def test_runs_on_postgres(self):
        assert connection.vendor == "postgresql"

    @pytest.mark.parametrize("query", ["agua", "Agua", "água", "ÁGUA", "WATER"])
    @pytest.mark.parametrize("model", [ExpenseCategory, Bank])
    def test_label_ignores_accents(self, admin_site, model, query):
        match = model.objects.create(code="WATER", label="Água")
        model.objects.create(code="GAS", label="Gás")
        response = admin_site.get(reverse(f"admin:core_{model._meta.model_name}_changelist"), {"q": query})
        assert list(response.context["cl"].queryset) == [match]

    @pytest.mark.parametrize("query", ["cotacao", "cotação", "servico"])
    def test_nfe_sample_ignores_accents(self, admin_site, superuser, query):
        match = NfeSample.objects.create(description="Serviço", body="Cotação", created_by=superuser)
        NfeSample.objects.create(description="Other", body="Other", created_by=superuser)
        response = admin_site.get(reverse("admin:core_nfesample_changelist"), {"q": query})
        assert list(response.context["cl"].queryset) == [match]
