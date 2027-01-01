# AutoDnevnik

AutoDnevnik is a vehicle ownership web app developed as an individual project for an advanced web services design course. It is designed to track petrol, diesel, and electric vehicles, service history, fuel and charging, mileage, expenses, and reminders. It includes automotive articles, an editorial CMS, user administration, and manual vehicle profiles with optional VINs.

## Project status

Angular and Laravel support public articles, session-based accounts, privately owned vehicles, the newsroom, and administration of categories and accounts. Use **Vozila** to open services, fuel or charging, expenses, reminders and statistics. The direct vehicle records view remains available at `/vozila/:id/evidencije`. The instructor approved AutoDnevnik and the use of Laravel. The seminar is a separate deliverable. See the [current tasks and verification history](docs/TASKS.md#trenutačno-stanje).

## Requirements

- PHP 8.4, Composer 2, Apache 2.4, and MySQL 8.4 for native development, or Docker Compose with Linux containers
- Node.js 24 LTS (24.15.0 or later) and npm for the frontend
- The containers provide PHP 8.4, Laravel 13, Apache 2.4, Composer 2, and MySQL 8.4
- The frontend uses Angular 22 and TypeScript. No global Angular CLI installation is needed.

## Native backend setup on Windows

1. Install PHP 8.4 x64 Thread Safe, Composer 2, Apache 2.4 x64, and MySQL Community Server 8.4. Add PHP and Composer to your PATH. In `php.ini`, set `extension_dir` and enable `pdo_mysql`, `curl`, `mbstring`, `openssl`, `fileinfo`, and `zip`.
2. Configure MySQL as the `MySQL84` Windows service on port 3306. Create the `autodnevnik` database with `utf8mb4_0900_ai_ci` and a local application user with privileges on that database. Use your own local password.
3. In Apache's `conf/httpd.conf`, listen on `127.0.0.1:8080` and set `DocumentRoot` to this checkout's `backend/public` directory. Load the PHP module with `LoadModule php_module "C:/php/php8apache2_4.dll"`, set `PHPIniDir` to the PHP directory, and add `SetHandler application/x-httpd-php` in a `<FilesMatch "\.php$">` block. Set `DirectoryIndex index.php`. In the directory block for `backend/public`, set `Options -Indexes`, `AllowOverride None`, `Require all granted`, and `FallbackResource /index.php`. Deny access to dotfiles with `Require all denied` in a `<FilesMatch "^\.">` block. Disable the default CGI script alias. Run `httpd.exe -t` with your Apache configuration to check it.
4. In `backend/`, prepare the directories, copy the sample configuration if needed, and install the dependencies.

```powershell
New-Item -ItemType Directory -Force -Path 'bootstrap/cache','storage/logs','storage/framework/cache/data','storage/framework/sessions','storage/framework/views' | Out-Null
if (-not (Test-Path -LiteralPath .env)) { Copy-Item .env.example .env }
composer install
composer check-platform-reqs
```

Set `APP_ENV=local`, `APP_URL=http://127.0.0.1:8080`, `DB_HOST=127.0.0.1`, and `DB_PORT=3306` in `backend/.env`, along with the database name, username, and password. Generate a Laravel key with `php artisan key:generate` if `APP_KEY` is empty. Run `composer db:install` and check the result with `php artisan migrate:status`. Use `composer db:seed` if you need synthetic demo data.

Check MySQL with `Get-Service MySQL84`. If needed, start it with `Start-Service MySQL84` from an administrator PowerShell. Start Apache if port 8080 is free.

```powershell
& 'C:\Apache\Apache24\bin\httpd.exe' -d 'C:/Apache/Apache24'
```

Open the [database health endpoint](http://127.0.0.1:8080/api/v1/health) and check for `{"data":{"status":"ok"}}`. For DBeaver, connect to `127.0.0.1:3306` with the credentials in `backend/.env`. Docker's port 3307 points to a separate database.

## Docker backend setup

Run the Compose commands from the repository root. Copy the sample environment only if you have no existing local configuration:

```powershell
if (-not (Test-Path -LiteralPath .env)) { Copy-Item .env.example .env }
```

Set distinct local values for DB_PASSWORD and MYSQL_ROOT_PASSWORD in the root .env. Start Docker Desktop, then run:

```powershell
docker compose config --quiet
docker compose up -d --build
docker compose ps
docker compose exec web composer install
if (-not (Test-Path -LiteralPath backend/.env)) {
    Copy-Item backend/.env.example backend/.env
    docker compose exec web php artisan key:generate --no-interaction
}
docker compose exec web composer db:install
```

If backend/.env already exists with an empty APP_KEY, run the same key generation command once. Keep both environment files private. The database installer runs the Laravel migrations. It installs the initial SQL schema on an empty database or adopts a matching existing schema after checking its version, checksum, and tables. It rejects incomplete or unexpected schemas. The initial schema has no destructive rollback. Preserve existing data by avoiding migrate:fresh and migrate:refresh on a populated development database.

Optionally run `docker compose exec web composer db:seed` for synthetic demo data. The seeder runs only in the local environment, skips an existing user dataset, and writes generated accounts to the ignored file `backend/storage/demo-accounts.json`.

Open http://localhost:8080 for the API description and http://localhost:8080/api/v1/health for the database check. A healthy database returns `{"data":{"status":"ok"}}`. An unavailable or uninitialized database returns HTTP 503. Apache serves `backend/public/`. For a local MySQL client such as DBeaver, use host 127.0.0.1, port 3307, and the database name and application credentials from the root .env. Containers use db:3306.

## Frontend setup

```powershell
cd frontend
npm ci
npm start
```

Open [registration](http://localhost:4200/registracija) or [sign-in](http://localhost:4200/prijava). The development server proxies `/api/v1/**` to `http://127.0.0.1:8080`. Run `npm run build` in the frontend directory to write a production build to `frontend/dist/autodnevnik/browser/`. Serve the production frontend and API on the same origin for Laravel session cookies and CSRF protection.

## Trying the API in Swagger UI

Install Composer development dependencies and run Laravel with `APP_ENV=local`. Open [Swagger UI](http://127.0.0.1:8080/api-docs).

1. Use **Try it out** and **Execute** for `GET /api/v1/health` to check the database.
2. Run `GET /api/v1/auth/csrf` to receive the session and CSRF cookies. Swagger UI adds the CSRF header to write requests on the same origin.
3. Run `POST /api/v1/auth/register` with a unique test email. A new account returns `201` and a duplicate email returns `422`.
4. Sign in with `POST /api/v1/auth/login` and view the profile with `GET /api/v1/auth/me`. Use the documented `PATCH` operations to update the test profile or password.
5. Run `POST /api/v1/auth/logout`. It returns `204`, and the next profile request returns `401`.

If a request returns `419`, run the CSRF endpoint again on the same origin. Update the [OpenAPI specification](backend/resources/api-docs/openapi.yaml) when API routes or their contracts change.

## Data model

A user can own multiple vehicles. Each vehicle can have service entries, energy entries, additional expenses, and reminders. Articles have an author, a category, and up to one image. The database records fuel in liters, electricity in kWh, and costs in euros. Service and energy costs are recorded without duplication in additional expenses. Electric vehicle efficiency estimates are outside the initial scope. Vehicle data stays in AutoDnevnik. External VIN lookup was removed in phase 6.1. Each vehicle can have private trip estimates. The [trip planner](docs/ARCHITECTURE.md#privatni-planer-putovanja) uses HAC toll prices. Saved estimates are separate from fuel, charging, mileage, expenses and reminders.

After login, the home page shows vehicle costs, recent entries and upcoming reminders. Open **Vozila** to switch between records, reminders and statistics. Use **Prilozi** on a saved record or reminder to upload owner-only PDF, JPEG or PNG files up to 2 MB each. The [attachment migration](backend/database/migrations/2026_12_30_000000_create_record_attachments.php) stores files in MySQL and deletes them with the parent record.

For current Croatian fuel prices, choose a fuel grade under **Točenja goriva**, search for a station and select the product. Prices come from the [Ministry of Economy](https://www.mzoe-gor.hr/) and can be overridden. Enter the receipt values manually for past dates, missing products or discounts. The fuel price client uses the system trust store or `FUEL_CA_BUNDLE`, falling back to the configured `HAC_CA_BUNDLE` when available. Run `npm run test:session -- session.spec.ts` with `TEST_FUEL=1` on the isolated setup below to include a live station lookup.

For an existing installation, run `php artisan migrate` from `backend/` before opening the vehicle pages. The [profile migration](backend/database/migrations/2026_12_14_000000_expand_vehicle_profiles.php) preserves VINs and model years. Production year is required for new vehicles and stays unknown on older vehicles until the owner adds it. First registration and model year are optional. Power can be entered in kW or metric horsepower (KS). The API stores kW. See the [vehicle operations](backend/resources/api-docs/openapi.yaml) for all fields.

Use **Fotografija vozila** when adding or editing a vehicle to select or drop a JPEG, PNG or WebP image. The browser removes the original metadata and prepares a preview up to 1600 pixels on the longest side and 2 MiB. The [photo migration](backend/database/migrations/2026_12_31_000000_create_vehicle_photos.php) stores one private image per vehicle and deletes it with the vehicle. Without a photo, the app displays a silhouette based on the body type.

See the [SQL schema](backend/database/schema.sql), [migrations](backend/database/migrations/), and [ER diagram](docs/er-diagram.svg).

## Trip planner

Run `php artisan migrate` from `backend/` to add `trip_plans`. Set `HAC_TOKEN` in the ignored `backend/.env` using the public access instructions in the [HAC dataset](https://data.gov.hr/ckan/hr/dataset/cjenik-cestarine-hac). Keep TLS certificate verification enabled. If PHP lacks a trusted CA bundle, configure `curl.cainfo` or set `HAC_CA_BUNDLE` to an absolute path to a trusted PEM bundle in `backend/.env`. Docker uses the container's trust store by default. To override it, set `HAC_CA_BUNDLE` in the root `.env` to a path inside the container.

Sign in and open **Planer putovanja** from the navigation or a vehicle. Enter distance and energy price for the selected vehicle. The planner suggests a full-tank average for petrol and diesel when available. Choose one way, a return along the same route or a different return route. The same-route option reverses toll sections and checks the return prices. Use **Druga ruta** to enter a different route or a manual return toll when a price is missing. You can combine HAC prices and manual tolls, then add a vignette or parking once for the trip. Manual planning also works without a token or during an outage.

The server caches successful HAC responses for one hour. Select **Izračunaj** to review the amounts before saving. Opening a plan shows the stored prices and their source. Editing and recalculating lets you review changes before replacing the saved plan.

## Development checks

For native Windows development, run these commands from `backend/` while Apache and MySQL are running.

```powershell
composer lint
php vendor/bin/php-cs-fixer fix --dry-run --diff
$env:TEST_BASE_URL = 'http://127.0.0.1:8080'
composer test
```

For Docker, run the backend commands from the repository root after installing the schema.

```powershell
docker compose exec web composer lint
docker compose exec web composer format:check
docker compose exec web composer test
```

From the frontend directory:

```powershell
npm run format:check
npm run build
npm exec -- playwright install --only-shell chromium
npm run test:browser
```

Backend formatting follows PSR-12 through PHP CS Fixer. Frontend formatting uses Prettier. The backend tests cover JSON response contracts, database behavior, and HTTP checks. PHP database tests roll back their test records. The frontend browser check covers keyboard focus at 320 and 1280 px, a successful registration, field errors and the submit button using simulated API responses.

Run `npm run test:visual` from `frontend/` on Windows to compare additional expenses with the [reference screenshot](frontend/tests/expenses.visual.spec.ts-snapshots/dodatni-troskovi-visual-win32.png). The [test](frontend/tests/expenses.visual.spec.ts) supplies fixed account, vehicle and expense responses and needs no database. Use the Chromium headless shell installed by the locked Playwright version and the same Segoe UI system fonts. The visual project fixes the viewport at 1280 × 900 CSS pixels, device scale factor 1, Croatian locale and Zagreb time zone.

The comparison leaves the reference unchanged. If it fails, inspect the actual image and diff under `frontend/test-results/`. For an intentional visual change, review both widths, then run `npm exec -- playwright test --project=visual --update-snapshots=changed` from `frontend/` in the same Windows environment. Review the new PNG and rerun `npm run test:visual`.

For browser tests on Windows, point both the test Apache instance and PHP CLI at the same disposable database and separate Laravel storage directory. In the test Apache configuration, set `SetEnv LARAVEL_STORAGE_PATH "C:/path/to/test/storage"` and set `$env:LARAVEL_STORAGE_PATH` to the same directory in PowerShell. Prepare the writable subdirectories for sessions, file cache, views, private files and logs. Verify that a request to `/api/v1/auth/csrf` creates a session file under the test directory. Only then run `php artisan cache:clear` between browser suites to reset login limits in the test cache.

`npm run test:session` exercises registration, login, vehicles, their private records and logout through the real Angular proxy and Laravel. Run it from `frontend/` with Laravel on port 8080 connected to a disposable MySQL database with the schema installed. The tests create accounts that stay in that database. GitHub Actions runs these scenarios against its isolated MySQL instance. The trip tests simulate an outage and check manual entry. To include a real HAC request and recovery, configure the backend token and run the following in a fresh PowerShell session from `frontend/` with the isolated server running.

```powershell
$env:TEST_HAC = '1'
npm run test:session -- trip-planner --workers=1
```

Set `TRIP_SCREENSHOTS=1` for that run only to refresh the synthetic 320 px and 1280 px plan screenshots under `docs/`.

`npm run test:cms` checks newsroom filters, preview, draft recovery after a failed image upload, image management, article deletion, category administration and account administration through the same Angular proxy and Laravel server. First run `php tests/cms-browser-fixture.php` from `backend/` with the test database configuration. The fixture accepts `APP_ENV=test` or `testing` and requires a disposable database name ending in `_test`. Run the browser tests with Laravel pointing to that database. Rerun the fixture before each suite run to reset the synthetic accounts. GitHub Actions prepares the fixture and runs both browser projects against its isolated MySQL instance.

CI checks the [OpenAPI document](backend/resources/api-docs/openapi.yaml) against the Laravel route list and validates one accepted and one rejected payload for the [article creation JSON Schema](backend/resources/api-docs/create-article.schema.json). Run the same check from the repository root with Python 3.13 and the backend Composer dependencies installed.

```powershell
python -m pip install -r backend/tests/api-contract-requirements.txt
php backend/artisan route:list --json --except-vendor | python -X utf8 backend/tests/api-contract.py
```

After a Playwright failure, download `playwright-registration` or `playwright-application` from the GitHub Actions run. Extract the archive and open its `trace.zip` from `frontend/` with `npm exec -- playwright show-trace <path-to-trace.zip>`.

Use `docker compose stop` to stop the services while preserving the database volume. `docker compose down` also removes containers and the network. Keep the volume if you need the data. MySQL initialization passwords apply when the data volume is first created.

## Project documentation

- [Project and topic proposal](docs/PROJECT.md)
- [Requirements and submission](docs/REQUIREMENTS.md)
- [Architecture and data model](docs/ARCHITECTURE.md)
- [Development workflow](docs/workflow.md)
- [Phases and current tasks](docs/TASKS.md)
- [Decisions](docs/DECISIONS.md)
- [Original Croatian README with detailed setup notes](https://github.com/dcirko/AutoDnevnik/blob/5b2d780ca4ff470e9aae2bfd5f163c379c031204/README.md)

OpenAI Codex assisted with requirements analysis, planning, documentation, environment setup, initial implementation and tests, and the move to Laravel. The author reviews the work and is responsible for understanding and verifying the submitted project.
