import tomllib
from pathlib import Path
from pydantic import BaseModel, ConfigDict, Field


class SeedModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


class SeedCurrency(SeedModel):
    label: str
    symbol: str


class SeedCategory(SeedModel):
    label: str
    sub: dict[str, str] = Field(default_factory=dict)


class SeedData(SeedModel):
    currencies: dict[str, SeedCurrency] = Field(default_factory=dict)
    banks: dict[str, str] = Field(default_factory=dict)
    companies: dict[str, str] = Field(default_factory=dict)
    categories: dict[str, SeedCategory] = Field(default_factory=dict)
    personal_categories: dict[str, SeedCategory] = Field(default_factory=dict)
    personal_deposit_sources: dict[str, str] = Field(default_factory=dict)


def load_seed_data(path: Path) -> SeedData:
    """Read and validate the seed file."""
    return SeedData.model_validate(tomllib.loads(path.read_text(encoding="utf-8")))
