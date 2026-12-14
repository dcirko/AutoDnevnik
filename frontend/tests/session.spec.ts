import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

test('sesija štiti vozila od prijave do odjave', async ({ page, context }) => {
  test.setTimeout(60_000);
  const email = 'session-' + randomUUID() + '@example.test';
  const password = 'Lozinka za test 123';
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/vozila');
  await expect(page.getByRole('alert')).toHaveText('Prijavi se za pristup.');

  await page.goto('/registracija');
  await page.getByLabel('Ime', { exact: true }).fill('Testni vlasnik');
  await page.getByLabel('E-mail adresa').fill(email);
  await page.getByLabel('Lozinka', { exact: true }).fill(password);
  await page.getByLabel('Potvrdi lozinku').fill(password);
  await page.getByRole('button', { name: 'Izradi račun' }).click();
  await expect(page.getByRole('status')).toHaveText('Račun je uspješno stvoren.');
  await page.getByRole('link', { name: 'Prijavi se', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Prijava', exact: true })).toBeVisible();
  const loginEmail = page.getByLabel('E-mail adresa');
  const loginPassword = page.getByLabel('Lozinka', { exact: true });
  const wrongPassword = 'Pogrešna testna lozinka';
  await loginEmail.fill(email);
  await loginPassword.fill(wrongPassword);
  await expect(loginEmail).toHaveValue(email);
  await expect(loginPassword).toHaveValue(wrongPassword);
  const loginResponse = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === '/api/v1/auth/login' &&
      response.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Prijavi se' }).click();
  const rejected = await loginResponse;
  expect(rejected.request().postDataJSON()).toEqual({ email, password: wrongPassword });
  const alert = page.getByRole('alert');
  await expect(alert).toBeVisible();
  const fieldErrors = await page.locator('.field .error').allTextContents();
  expect(
    rejected.status(),
    [await alert.textContent(), ...fieldErrors].filter(Boolean).join(' '),
  ).toBe(401);
  await expect(alert).toContainText('nisu ispravni');
  await loginPassword.fill(password);
  await page.getByRole('button', { name: 'Prijavi se' }).click();
  await expect(page.getByRole('heading', { name: 'Moj profil' })).toBeVisible();
  const session = (await context.cookies()).find((cookie) => cookie.name === 'autodnevnik_session');
  expect(session?.httpOnly).toBe(true);

  const listResponse = Promise.withResolvers<void>();
  await page.route(
    '**/api/v1/vehicles',
    async (route) => {
      await listResponse.promise;
      await route.fulfill({
        status: 503,
        json: { error: { message: 'Usluga trenutačno nije dostupna.' } },
      });
    },
    { times: 1 },
  );
  await page.getByRole('link', { name: 'Moja vozila' }).click();
  try {
    await expect(page.getByRole('status')).toHaveText('Učitavanje vozila…');
  } finally {
    listResponse.resolve();
  }
  await expect(page.getByRole('alert')).toHaveText('Usluga trenutačno nije dostupna.');
  await page.getByRole('button', { name: 'Pokušaj ponovno' }).click();
  await expect(page.getByText('Još nemaš dodanih vozila.')).toBeVisible();
  await page.getByRole('link', { name: 'Dodaj vozilo' }).click();
  await page.getByRole('button', { name: 'Spremi vozilo' }).click();
  await expect(page.getByLabel('Naziv')).toHaveAttribute('aria-invalid', 'true');
  await page.setViewportSize({ width: 320, height: 900 });
  const name = page.getByLabel('Naziv');
  await name.focus();
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Marka')).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await name.fill('Testno vozilo');
  await page.getByLabel('Marka').fill('Toyota');
  await page.getByLabel('Model', { exact: true }).fill('Yaris');
  await page.getByLabel('Godina proizvodnje').fill('2020');
  await page.getByLabel('Vrsta energije', { exact: true }).selectOption('petrol');
  await page.getByLabel('Početna kilometraža (km)').fill('0');
  const lookupCalls: string[] = [];
  page.on('request', (request) => {
    if (/vin-lookup|vpic[.]nhtsa/.test(request.url())) lookupCalls.push(request.url());
  });
  const identity = page.getByText('Identifikacija i datumi', { exact: true });
  await identity.focus();
  await page.keyboard.press('Enter');
  await page.getByLabel('Modelna godina').fill('2021');
  await page.getByLabel('Datum prve registracije').fill('2022-05-01');
  await page.getByLabel('VIN', { exact: true }).fill('123');
  await identity.click();
  await page.getByRole('button', { name: 'Spremi vozilo' }).click();
  await expect(page.getByText(/VIN mora imati/)).toBeVisible();
  await page.getByLabel('VIN', { exact: true }).fill('jtdbr32e720123456');
  await page.getByText('Izvedba vozila', { exact: true }).click();
  await page.getByLabel('Karoserija', { exact: true }).selectOption('other');
  await page.getByLabel('Druga karoserija').fill('Targa');
  await page.getByLabel('Država proizvodnje').fill('Francuska');
  await page.getByText('Motor i prijenos', { exact: true }).click();
  await page.getByLabel('Snaga (KS)').fill('150');
  await expect(page.getByLabel('Snaga (kW)')).toHaveValue('110.32');
  await page.getByLabel('Snaga (kW)').fill('81');
  await expect(page.getByLabel('Snaga (KS)')).toHaveValue('110');
  await page.getByLabel('Vrsta energije').selectOption('electricity');
  await expect(page.getByLabel('Obujam (cm³)')).toBeHidden();
  await page.getByLabel('Vrsta energije').selectOption('petrol');
  await page.getByLabel('Emisijski standard', { exact: true }).selectOption('euro6d_temp');
  await page.getByLabel('Pogonski kotači').selectOption('4wd');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.getByRole('button', { name: 'Spremi vozilo' }).click();
  await expect(page.getByRole('heading', { name: 'Testno vozilo' })).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: 'spremljeno' })).toHaveText(
    'Vozilo je spremljeno.',
  );
  await page.reload();
  await expect(page.getByText('Targa')).toBeVisible();
  await expect(page.getByText('Francuska')).toBeVisible();
  await expect(page.getByText('Euro 6d-TEMP')).toBeVisible();
  await identity.click();
  await expect(page.getByText('JTDBR32E720123456')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.setViewportSize({ width: 1280, height: 900 });
  const vehicleUrl = new URL(page.url()).pathname;

  await page.getByRole('link', { name: 'Uredi vozilo' }).click();
  await expect(page.getByLabel('Naziv')).toHaveValue('Testno vozilo');
  await expect(page.getByLabel('Modelna godina')).toHaveValue('2021');
  await expect(page.getByLabel('Druga karoserija')).toHaveValue('Targa');
  await expect(page.getByLabel('Snaga (KS)')).toHaveValue('110');
  await expect(page.getByLabel('Snaga (kW)')).toHaveValue('81');
  await page.getByLabel('Karoserija', { exact: true }).selectOption('sedan');
  await page.getByLabel('Naziv').fill('Preimenovano vozilo');
  await page.getByRole('button', { name: 'Spremi vozilo' }).click();
  await expect(page.getByRole('heading', { name: 'Preimenovano vozilo' })).toBeVisible();
  await expect(page.getByText('Limuzina')).toBeVisible();
  await expect(page.getByText('81 kW / 110 KS')).toBeVisible();
  await page.getByRole('link', { name: 'Sva moja vozila' }).click();
  await expect(page.getByText('Toyota Yaris · 2020')).toBeVisible();
  await page.getByRole('link', { name: 'Preimenovano vozilo' }).click();
  expect(lookupCalls).toEqual([]);
  await page.getByRole('button', { name: 'Obriši vozilo' }).click();
  const confirmation = page.getByRole('dialog', { name: 'Obrisati vozilo?' });
  await expect(confirmation.getByRole('button', { name: 'Odustani' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(confirmation).toBeHidden();
  await expect(page.getByRole('button', { name: 'Obriši vozilo' })).toBeFocused();
  await page.getByRole('button', { name: 'Obriši vozilo' }).click();
  await confirmation.getByRole('button', { name: 'Potvrdi brisanje' }).click();
  await expect(page.getByRole('status')).toHaveText('Vozilo je obrisano.');
  await page.goto(vehicleUrl);
  await expect(page.getByRole('heading', { name: 'Vozilo nije pronađeno' })).toBeVisible();

  await page.getByRole('link', { name: 'Moj profil' }).click();
  await page.getByRole('button', { name: 'Odjavi se' }).click();
  await expect(page).toHaveURL(/\/prijava$/);
  await page.goto(vehicleUrl);
  await expect(page.getByRole('alert')).toHaveText('Prijavi se za pristup.');
  await page.goto('/vozila/novo');
  await expect(page.getByRole('alert')).toHaveText('Prijavi se za pristup.');
  await expect(page.getByRole('button', { name: 'Spremi vozilo' })).toHaveCount(0);
});

test('staro vozilo bez godine proizvodnje šalje samo promijenjeni naziv i zadržava unos nakon greške', async ({
  page,
}) => {
  const vehicle = {
    id: 42,
    name: 'Stari auto',
    make: 'Demo',
    model: 'A',
    production_year: null,
    model_year: 2021,
    initial_odometer_km: 5000,
    energy_type: 'diesel',
    vin: 'JTDBR32E720123456',
    power_kw: null,
    first_registration_date: null,
    license_plate: null,
    generation: null,
    body_type: null,
    body_type_other: null,
    production_country: null,
    engine_code: null,
    displacement_cc: null,
    emission_standard: null,
    emission_standard_other: null,
    transmission: null,
    transmission_other: null,
    gear_count: null,
    drive_type: null,
  };
  await page.setViewportSize({ width: 320, height: 900 });
  const pending = Promise.withResolvers<void>();
  await page.route('**/api/v1/vehicles/42', async (route) => {
    await pending.promise;
    await route.fulfill({ json: { data: vehicle } });
  });
  await page.goto('/vozila/42/uredi');
  await expect(page.getByText('Učitavanje obrasca…')).toBeVisible();
  pending.resolve();
  await expect(page.getByLabel('Godina proizvodnje')).toHaveValue('');
  await expect(page.getByLabel('VIN', { exact: true })).toHaveValue(vehicle.vin);
  await expect(page.getByLabel('Modelna godina')).toHaveValue('2021');
  await page.getByLabel('Naziv').fill('Novi naziv');
  await page.route('**/api/v1/auth/csrf', (route) => route.fulfill({ status: 204 }));
  await page.route(
    '**/api/v1/vehicles/42',
    (route) => route.fulfill({ status: 422, json: { error: { message: 'Provjeri naziv.' } } }),
    { times: 1 },
  );
  const request = page.waitForRequest((req) => req.method() === 'PATCH');
  await page.getByRole('button', { name: 'Spremi vozilo' }).click();
  expect((await request).postDataJSON()).toEqual({ name: 'Novi naziv' });
  await expect(page.getByRole('alert')).toHaveText('Provjeri naziv.');
  await expect(page.getByLabel('Naziv')).toHaveValue('Novi naziv');
});
