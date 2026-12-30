<h1 align="center">
  <img src="https://raw.githubusercontent.com/ddc/finances/refs/heads/main/frontend/public/favicon.svg" alt="finances" width="150">
  <br>
  Personal finance management app
</h1>

<p align="center">
    <a href="https://github.com/sponsors/ddc"><img src="https://img.shields.io/static/v1?style=plastic&label=Sponsor&message=%E2%9D%A4&logo=GitHub&color=ff69b4" alt="Sponsor"/></a>
    <br>
    <a href="https://ko-fi.com/ddc"><img src="https://img.shields.io/badge/Ko--fi-ddc-FF5E5B?style=plastic&logo=kofi&logoColor=white&color=brightgreen" alt="Ko-fi"/></a>
    <a href="https://www.paypal.com/ncp/payment/6G9Z78QHUD4RJ"><img src="https://img.shields.io/badge/Donate-PayPal-brightgreen.svg?style=plastic&logo=paypal&logoColor=white" alt="Donate"/></a>
    <br>
    <a href="https://opensource.org/licenses/MIT"><img src="https://img.shields.io/badge/License-MIT-yellow.svg?style=plastic&logo=creativecommons&logoColor=FFFFFF" alt="License: MIT"/></a>
    <a href="https://github.com/ddc/finances/releases/latest"><img src="https://img.shields.io/github/v/release/ddc/finances?style=plastic&logo=github&logoColor=white" alt="Release"/></a>
    <br>
    <a href="https://github.com/ddc/finances/issues"><img src="https://img.shields.io/github/issues/ddc/finances?style=plastic&logo=github&logoColor=white" alt="issues"/></a>
    <a href="https://github.com/ddc/finances/actions/workflows/workflow.yml"><img src="https://img.shields.io/github/actions/workflow/status/ddc/finances/workflow.yml?style=plastic&logo=github&logoColor=white&label=CI%2FCD%20Pipeline" alt="CI/CD Pipeline"/></a>
    <a href="https://actions-badge.atrox.dev/ddc/finances/goto?ref=main"><img src="https://img.shields.io/endpoint.svg?url=https%3A//actions-badge.atrox.dev/ddc/finances/badge?ref=main&label=build&logo=github&style=plastic" alt="Build Status"/></a>
    <br>
    <a href="https://www.python.org/downloads"><img src="https://img.shields.io/badge/python-3.15-blue.svg?style=plastic&logo=python&logoColor=3776AB" alt="Python"/></a>
    <a href="https://www.djangoproject.com"><img src="https://img.shields.io/badge/Django-6.1-092E20.svg?style=plastic&logo=django&logoColor=white" alt="Django"/></a>
    <a href="https://react.dev"><img src="https://img.shields.io/badge/React-19.3-61DAFB.svg?style=plastic&logo=react&logoColor=white" alt="React"/></a>
    <a href="https://bun.sh"><img src="https://img.shields.io/badge/Bun-1.5-fbf0df.svg?style=plastic&logo=bun&logoColor=white" alt="Bun"/></a>
    <a href="https://github.com/astral-sh/uv"><img src="https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/astral-sh/uv/main/assets/badge/v0.json&style=plastic" alt="uv"/></a>
    <a href="https://github.com/astral-sh/ruff"><img src="https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/astral-sh/ruff/main/assets/badge/v2.json&style=plastic" alt="Ruff"/></a>
    <br>
    <a href="https://sonarcloud.io/component_measures?id=ddc_finances&metric=coverage"><img src="https://img.shields.io/sonar/coverage/ddc_finances?server=https%3A%2F%2Fsonarcloud.io&style=plastic&logo=sonarqubecloud&logoColor=white" alt="SonarCloud Coverage"/></a>
    <a href="https://sonarcloud.io/component_measures?id=ddc_finances&metric=Security"><img src="https://sonarcloud.io/api/project_badges/measure?project=ddc_finances&metric=security_rating" alt="Security Rating"/></a>
    <a href="https://sonarcloud.io/component_measures?id=ddc_finances&metric=Reliability"><img src="https://sonarcloud.io/api/project_badges/measure?project=ddc_finances&metric=reliability_rating" alt="Reliability Rating"/></a>
    <a href="https://sonarcloud.io/component_measures?id=ddc_finances&metric=Maintainability"><img src="https://sonarcloud.io/api/project_badges/measure?project=ddc_finances&metric=sqale_rating" alt="Maintainability Rating"/></a>
    <a href="https://sonarcloud.io/dashboard?id=ddc_finances"><img src="https://img.shields.io/sonar/quality_gate/ddc_finances?server=https%3A%2F%2Fsonarcloud.io&style=plastic&logo=sonarqubecloud&logoColor=white" alt="Quality Gate Status"/></a>
</p>

## Table of Contents

- [Screenshots](#screenshots)
- [Stack](#stack)
- [Timezone Handling](#timezone-handling)
- [API Endpoints](#api-endpoints)
- [Setup](#setup)
- [PTAX Exchange Rates](#ptax-exchange-rates)
- [Development](#development)
- [Running Tests](#running-tests)
- [Deployment](#deployment)
- [Local Development with Database](#local-development-with-database)
- [License](#license)
- [Support](#support)

---

## Screenshots

![Dashboard](.github/images/dashboard1.png)

![Dashboard](.github/images/dashboard2.png)

## Stack

| Layer           | Technology                                           |
|-----------------|------------------------------------------------------|
| Backend         | Django + Django REST Framework                       |
| Frontend        | React+ Vite + MUI + Recharts                         |
| Database        | PostgreSQL (data + file storage)                     |
| Auth            | httpOnly cookie + token expiration                   |
| TLS             | TLSv1.3 self-signed certificates                     |
| i18n            | EN-US, PT-BR (locale-aware number formatting)        |
| File Storage    | PDF files stored in PostgreSQL (BinaryField)         |
| Package Manager | uv (backend), bun (frontend)                         |
| Linting         | ruff (backend), eslint (frontend)                    |
| Testing         | pytest + testcontainers (backend), vitest (frontend) |
| Deploy          | Docker Compose with HTTPS                            |

## Timezone Handling

| Layer              | Timezone                                                        |
|--------------------|-----------------------------------------------------------------|
| **Database**       | UTC (always)                                                    |
| **Django API**     | Returns UTC strings                                             |
| **React frontend** | Converts to browser's local timezone via `toLocaleDateString()` |
| **Django admin**   | Uses `DJANGO_TIME_ZONE` from `.env`                             |

Timestamps are always stored in UTC. The frontend displays them in the user's browser timezone automatically. The
`DJANGO_TIME_ZONE` env var only affects the Django admin panel.

## API Endpoints

Base URL: `/api/v1/`

### Authentication

| Method | Endpoint      | Description                    | Auth     |
|--------|---------------|--------------------------------|----------|
| POST   | /auth/login/  | Login, returns httpOnly cookie | Public   |
| POST   | /auth/logout/ | Logout, clears cookie          | Required |
| GET    | /auth/me/     | Current user info + role       | Required |

### Dashboard

| Method | Endpoint             | Description                                     | Auth     |
|--------|----------------------|-------------------------------------------------|----------|
| GET    | /dashboard/          | Company aggregated data (year, month, currency) | Required |
| GET    | /personal/dashboard/ | Personal aggregated data (year, month)          | Required |

### CRUD Endpoints

| Method         | Endpoint           | Description               | Auth                    |
|----------------|--------------------|---------------------------|-------------------------|
| GET/POST       | /expenses/         | List / Create expenses    | Read: all, Write: admin |
| GET/PUT/DELETE | /expenses/{id}/    | Detail / Update / Delete  | Read: all, Write: admin |
| GET/POST       | /deposits/         | List / Create deposits    | Read: all, Write: admin |
| GET/PUT/DELETE | /deposits/{id}/    | Detail / Update / Delete  | Read: all, Write: admin |
| GET/POST       | /transfers/        | List / Create transfers   | Read: all, Write: admin |
| GET/PUT/DELETE | /transfers/{id}/   | Detail / Update / Delete  | Read: all, Write: admin |
| GET/POST       | /nfe-samples/      | List / Create NFE samples | Read: all, Write: admin |
| GET/PUT/DELETE | /nfe-samples/{id}/ | Detail / Update / Delete  | Read: all, Write: admin |

### Personal Endpoints

Company transfers are also listed by `/personal/deposits/` and are updated through `/transfers/{id}/`.

| Method         | Endpoint                                  | Description                      | Auth                    |
|----------------|-------------------------------------------|----------------------------------|-------------------------|
| GET/POST       | /personal/expenses/                       | List / Create personal expenses  | Read: all, Write: admin |
| GET/PUT/DELETE | /personal/expenses/{id}/                  | Detail / Update / Delete         | Read: all, Write: admin |
| GET/POST       | /personal/deposits/                       | List / Create personal deposits  | Read: all, Write: admin |
| GET/PUT/DELETE | /personal/deposits/{id}/                  | Detail / Update / Delete         | Read: all, Write: admin |
| GET            | /personal/expenses/{id}/file/{file_type}/ | Download personal expense file   | Required                |
| GET            | /personal/deposits/{id}/file/             | Download personal deposit file   | Required                |
| GET            | /personal/expense-categories/             | List personal expense categories | Required                |
| GET            | /personal/expense-sub-categories/         | List personal sub-categories     | Required                |
| GET            | /personal/deposit-sources/                | List personal deposit sources    | Required                |

### File Downloads (PDF stored in PostgreSQL)

| Method | Endpoint                     | Description           | Auth     |
|--------|------------------------------|-----------------------|----------|
| GET    | /expenses/{id}/file/         | Download Receipt PDF  | Required |
| GET    | /deposits/{id}/file/nfe/     | Download NFE PDF      | Required |
| GET    | /deposits/{id}/file/invoice/ | Download Invoice PDF  | Required |
| GET    | /transfers/{id}/file/        | Download Transfer PDF | Required |

### Lookup Tables (read-only)

| Method | Endpoint             | Description             | Auth     |
|--------|----------------------|-------------------------|----------|
| GET    | /expense-categories/ | List expense categories | Required |
| GET    | /currencies/         | List currencies         | Required |
| GET    | /companies/          | List companies          | Required |
| GET    | /banks/              | List banks              | Required |

## Setup

### 1. Create database user and database

```sql
SELECT pg_terminate_backend(pid)
  FROM pg_stat_activity
 WHERE datname = 'finances'
   AND pid <> pg_backend_pid();
DROP
DATABASE IF EXISTS finances;
DROP ROLE if EXISTS finances;
CREATE
USER finances WITH PASSWORD 'finances';
CREATE
DATABASE finances OWNER finances;
GRANT ALL PRIVILEGES ON DATABASE
finances TO finances;
```

### 2. Configure environment

```bash
cp .env.example .env
cp seed.example.toml seed.toml
# Edit .env and seed.toml with your values
```

Generate a secret key:

```bash
python3 -c "import secrets; print(secrets.token_urlsafe(50))"
```

### 3. Generate TLS certificates

```bash
./utilities/create_tls_certs.sh
```

Import `certs/finances_ca.crt` into your browser's trusted certificate authorities.

The server certificate lasts 825 days. Run the script again to renew it or after changing the IPs in
`DJANGO_ALLOWED_HOSTS`, then apply it with `docker compose up -d --force-recreate`. The existing CA is reused, so there
is no need to import it again. To create a new CA, run `./utilities/create_tls_certs.sh --new-ca` and import it.

### 4. Start the application

```bash
docker compose up -d --build
```

On startup, the backend automatically:

- Runs database migrations
- Clears all auth tokens (forces re-login)
- Seeds lookup data (categories, currencies, companies, banks) and creates the admin user
- Collects static files
- Starts gunicorn

### 5. Seed data

Seed data runs automatically on every deploy. To run it manually:

```bash
docker compose exec backend /app/.venv/bin/python manage.py seed_data
```

This creates (if not already existing):

- **Admin user** — credentials from `ADMIN_USERNAME` / `ADMIN_PASSWORD` in `.env`
- **Lookup data** — from `seed.toml`:

| Section                      | Content                                                                     |
|------------------------------|-----------------------------------------------------------------------------|
| `[currencies]`               | `CODE = { label = "Name", symbol = "$" }`                                   |
| `[banks]`                    | `CODE = "Name"`                                                             |
| `[companies]`                | `CODE = "Name"`                                                             |
| `[categories.CODE]`          | Expense category `label`, with its sub-categories in `[categories.CODE.sub]` |
| `[personal_categories.CODE]` | Same format. The Personal section is hidden while no personal category exists |
| `[personal_deposit_sources]` | `CODE = "Name"`. Company transfers are listed as personal deposits automatically |

To add a sub-category, add a line under its category:

```toml
[personal_categories.CAR]
label = "Car"
[personal_categories.CAR.sub]
INSURANCE = "Insurance"
FINES = "Fines"
```

Restart the backend to apply changes to `seed.toml`. Existing rows are never changed or deleted.

Or create a user manually:

```bash
docker compose exec backend /app/.venv/bin/python manage.py createsuperuser
```

### 6. Managing lookup tables

Expense categories, currencies, companies, and banks can be added, edited, or removed via the Django admin panel at
`/admin/`. The frontend dropdowns update automatically from the database — no code changes needed.

## PTAX Exchange Rates

Exchange rates are fetched from the Banco Central do Brasil (BCB) Olinda PTAX OData service:

```
PTAX_API_URL=https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata
```

`PTAX_API_URL` **must be a BCB-Olinda-compatible OData URL.** The fetcher in `backend/core/services/ptax.py` hardcodes
the OData function paths (`CotacaoDolarPeriodo`, `CotacaoMoedaPeriodo`), query parameters (`@di`, `@df`, `$format`,
`$top`, `$orderby`), the `MM-DD-YYYY` date format, and the response shape (`value[].cotacaoCompra`,
`cotacaoVenda`, `dataHoraCotacao`). Pointing it at any other provider will fail to parse.

`PTAX_CACHE_TTL_SECONDS` controls how long fetched rates are cached in memory (per-currency).

> **Note:** PTAX is the official daily reference rate published by BCB (calculated 4× per day, frozen after the
> ~13:10 BRT closing PTAX). Banks' intraday commercial rates are *not* PTAX — track those manually via the
> `exchange_rate_effective` field on a Deposit if you need the rate the bank actually applied.

## Development

### Backend

Requires [UV](https://docs.astral.sh/uv/getting-started/installation/) to be installed.

```bash
cd backend
uv sync --all-groups
```

### Frontend

Requires [Bun](https://bun.sh/) to be installed.

```bash
cd frontend
bun install
bun run dev
```

### Running tests

From the `backend/` directory:

```bash
# All tests
uv run poe tests

# Backend only
uv run poe test-backend              # unit tests + coverage
uv run poe test-backend-integration  # integration tests (testcontainers)
uv run poe test-backend-docker       # docker tests (hadolint, compose)

# Frontend only
uv run poe test-frontend             # unit tests
uv run poe test-frontend-integration # integration tests

# Linting
uv run poe linter-backend            # ruff
uv run poe linter-frontend           # eslint

# Update dependencies
uv run poe update-backend
uv run poe update-frontend
uv run poe sync-version              # sync pyproject.toml version to package.json
```

## Deployment

### Update and restart

```bash
./utilities/update.sh
```

### Start / Stop

```bash
./utilities/start.sh
./utilities/stop.sh
```

## Local development with database

For local development with a containerized PostgreSQL:

### 1. Start the database

```bash
docker compose -f docker-compose-localdb.yml up -d
```

This starts PostgreSQL, runs migrations, and seeds lookup data automatically.

Set `POSTGRES_HOST` in `.env`:

```
POSTGRES_HOST=localhost
```

### 2. Start the backend

```bash
cd backend
uv run python manage.py runserver 8000
```

### 3. Start the frontend

```bash
cd frontend
bun run dev
```

Open `http://localhost:5173` in the browser. The Vite dev server proxies API requests to the backend at `http://localhost:8000`.

## License
Released under the [MIT License](LICENSE)

## Support
If you find this project helpful, consider supporting development.

<a href='https://github.com/sponsors/ddc' target='_blank'><img height='24' style='border:0px;height:24px;' src='https://img.shields.io/badge/Sponsor-❤-ea4aaa?style=plastic&logo=github&logoColor=white' border='0' alt='Sponsor on GitHub' /></a>
<a href='https://ko-fi.com/ddc' target='_blank'><img height='30' style='border:0px;height:30px;' src='https://storage.ko-fi.com/cdn/kofi2.png?v=6' border='0' alt='Buy Me a Coffee at ko-fi.com' /></a>
<a href='https://www.paypal.com/ncp/payment/6G9Z78QHUD4RJ' target='_blank'><img height='30' style='border:0px;height:30px;' src='https://www.paypalobjects.com/digitalassets/c/website/marketing/apac/C2/logos-buttons/optimize/44_Yellow_PayPal_Pill_Button.png' border='0' alt='Donate via PayPal' /></a>
