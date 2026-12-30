from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import Self


class AppSettings(BaseSettings):
    # Admin
    ADMIN_USERNAME: str = Field(default="admin")
    ADMIN_PASSWORD: str = Field(default="admin123")

    # Auth
    TOKEN_EXPIRY_HOURS: int = Field(default=1)

    # Frontend App Port
    FRONTEND_PORT: int = Field(default=443)

    # Database
    POSTGRES_HOST: str = Field(default="localhost")
    POSTGRES_PORT: int = Field(default=5432)
    POSTGRES_DB: str = Field(default="finances")
    POSTGRES_USER: str = Field(default="finances")
    POSTGRES_PASSWORD: str = Field(default="finances")

    # Django
    DJANGO_DEBUG: bool = Field(default=False)
    DJANGO_SECRET_KEY: str = Field(default="dev-insecure-key")
    DJANGO_ALLOWED_HOSTS: str = Field(default="localhost,127.0.0.1")
    DJANGO_TIME_ZONE: str = Field(default="UTC")

    # PTAX
    PTAX_CACHE_TTL_SECONDS: int = Field(default=3600)
    PTAX_API_URL: str = Field(default="https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata")

    model_config = SettingsConfigDict(
        env_file=".env", env_file_encoding="utf-8", extra="allow", hide_input_in_errors=True
    )

    @model_validator(mode="after")
    def _require_secrets(self) -> Self:
        """Refuse to start on built-in secrets unless debug is enabled."""
        if self.DJANGO_DEBUG:
            return self
        missing = [
            name
            for name in ("ADMIN_PASSWORD", "DJANGO_SECRET_KEY")
            if name not in self.model_fields_set or not getattr(self, name).strip()
        ]
        if missing:
            raise ValueError("Missing required settings: " + ", ".join(missing))
        return self
