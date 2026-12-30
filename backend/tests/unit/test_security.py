import pytest
import uuid
from core.constants.app_settings import AppSettings
from pydantic import ValidationError
from rest_framework.test import APIClient
from unittest.mock import patch

BASE = "/api/v1/"
SECRETS = {"ADMIN_PASSWORD": "a-password", "DJANGO_SECRET_KEY": "a-key"}  # NOSONAR


@pytest.mark.django_db
class TestAnonymousAccess:
    @pytest.mark.parametrize(
        "path",
        [
            "expenses/",
            "deposits/",
            "transfers/",
            "nfe-samples/",
            "personal/expenses/",
            "personal/deposits/",
            "dashboard/",
            "personal/dashboard/",
            "banks/",
        ],
    )
    def test_read_requires_login(self, path):
        assert APIClient().get(BASE + path).status_code == 401

    def test_viewer_can_read(self, viewer_client):
        assert viewer_client.get(BASE + "expenses/").status_code == 200


@pytest.mark.django_db
class TestInvalidInput:
    @pytest.mark.parametrize("query", ["year=abc", "year=0", "year=99999", "month=x", "month=13", "month=-1"])
    @pytest.mark.parametrize("path", ["expenses/", "personal/deposits/", "dashboard/", "personal/dashboard/"])
    def test_period_returns_400(self, viewer_client, path, query):
        response = viewer_client.get(BASE + path + "?" + query)
        assert response.status_code == 400
        assert query.split("=")[0] in response.data

    @pytest.mark.parametrize(
        "path",
        [
            "expenses/{}/file/nfe/",
            "personal/expenses/{}/file/nfe/",
            "deposits/{}/file/nfe/",
            "transfers/{}/file/",
            "personal/deposits/{}/file/",
        ],
    )
    def test_unknown_file_returns_404(self, viewer_client, path):
        assert viewer_client.get(BASE + path.format(uuid.uuid4())).status_code == 404


@pytest.mark.django_db
class TestLogContents:
    def test_values_are_not_logged(self, admin_client, expense_category):
        payload = {
            "expense_date": "2026-01-05",
            "category": str(expense_category.id),
            "amount": "98765.43",
            "description": "private-note",
        }
        with patch("core.views.settings.LOG") as log:
            created = admin_client.post(BASE + "expenses/", payload)
            url = BASE + "expenses/" + str(created.data["id"]) + "/"
            assert admin_client.put(url, payload).status_code == 200
            assert admin_client.delete(url).status_code == 204
        logged = str(log.mock_calls)
        assert "amount" in logged
        assert "98765.43" not in logged
        assert "private-note" not in logged


class TestRequiredSecrets:
    @pytest.fixture(autouse=True)
    def clean_env(self, monkeypatch):
        for name in ("DJANGO_DEBUG", *SECRETS):
            monkeypatch.delenv(name, raising=False)

    def test_debug_is_off_by_default(self):
        assert AppSettings(_env_file=None, **SECRETS).DJANGO_DEBUG is False

    @pytest.mark.parametrize("name", list(SECRETS))
    @pytest.mark.parametrize("value", [None, "", " "])
    def test_missing_secret_is_rejected(self, monkeypatch, name, value):
        for key, secret in SECRETS.items():
            monkeypatch.setenv(key, secret)
        if value is None:
            monkeypatch.delenv(name)
        else:
            monkeypatch.setenv(name, value)
        with pytest.raises(ValidationError, match=name) as error:
            AppSettings(_env_file=None)
        assert not any(secret in str(error.value) for secret in SECRETS.values())

    def test_debug_allows_defaults(self, monkeypatch):
        monkeypatch.setenv("DJANGO_DEBUG", "true")
        assert AppSettings(_env_file=None).DJANGO_DEBUG is True
