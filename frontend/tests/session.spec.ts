import { randomUUID } from 'node:crypto';
import { expect, Page, test } from '@playwright/test';

async function registerOwner(page: Page) {
  const email = 'session-' + randomUUID() + '@example.test';
  const password = 'Lozinka za test 123!';
  await page.goto('/registracija');
  await page.getByLabel('Ime', { exact: true }).fill('Testni vlasnik');
  await page.getByLabel('E-mail adresa').fill(email);
  await page.getByLabel('Lozinka', { exact: true }).fill(password);
  await page.getByLabel('Potvrdi lozinku').fill(password);
  await page.getByRole('button', { name: 'Izradi račun' }).click();
  await expect(page.getByRole('status')).toHaveText('Račun je uspješno stvoren.');
  await page.getByRole('link', { name: 'Prijavi se', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Prijava', exact: true })).toBeVisible();
  return { email, password };
}

test('fotografija vozila od pretpregleda do brisanja i siluete', async ({ page }) => {
  test.setTimeout(60000);
  const { email, password } = await registerOwner(page);
  await page.getByLabel('E-mail adresa').fill(email);
  await page.getByLabel('Lozinka', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Prijavi se' }).click();
  await expect(page.getByRole('heading', { name: 'Pregled vozila' })).toBeVisible();
  await page.goto('/vozila/novo');
  await page.getByLabel('Naziv').fill('Plavi kombi');
  await page.getByLabel('Marka').fill('Ford');
  await page.getByLabel('Model', { exact: true }).fill('Transit');
  await page.getByLabel('Godina proizvodnje').fill('2020');
  await page.getByLabel('Vrsta energije', { exact: true }).selectOption('diesel');
  await page.getByLabel('Početna kilometraža (km)').fill('1000');
  await page.getByText('Izvedba vozila', { exact: true }).click();
  await page.getByLabel('Karoserija', { exact: true }).selectOption('van');
  const input = page.getByLabel('Odaberi fotografiju');
  await page.setViewportSize({ width: 320, height: 900 });
  await expect(input).toHaveCount(1);
  await input.setInputFiles({
    name: 'krivo.jpg',
    mimeType: 'image/jpeg',
    buffer: Buffer.from('tekst'),
  });
  await expect(page.getByRole('alert')).toContainText('fotografiju');
  const photo = async (width: number) => {
    const data = await page.evaluate((w) => {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = w / 2;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#0F3460';
      ctx.fillRect(0, 0, w, w / 2);
      return canvas.toDataURL().split(',')[1];
    }, width);
    await input.setInputFiles({
      name: 'kombi.png',
      mimeType: 'image/png',
      buffer: Buffer.from(data, 'base64'),
    });
    await expect(page.getByAltText('Pretpregled fotografije')).toHaveJSProperty(
      'naturalWidth',
      Math.min(width, 1600),
    );
  };
  await photo(2400);
  const save = page.getByRole('button', { name: 'Spremi vozilo' });
  await page.route('**/vehicles/*/photo', (r) => r.fulfill({ status: 503 }), { times: 1 });
  await save.click();
  await expect(page.getByRole('alert')).toContainText('Vozilo je spremljeno');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await save.click();
  const picture = page.locator('main app-vehicle-photo img').first();
  await expect(picture).toHaveJSProperty('naturalWidth', 1600);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.getByRole('button', { name: 'Povećaj fotografiju' }).press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('dialog').locator('img')).toHaveJSProperty('naturalWidth', 1600);
  await page.keyboard.press('Escape');
  await page.getByRole('link', { name: 'Sva moja vozila' }).click();
  await expect(page.getByRole('link', { name: 'Plavi kombi' })).toHaveCount(1);
  await expect(picture).toHaveJSProperty('naturalWidth', 1600);
  await page.goto('/');
  await expect(page.getByRole('combobox', { name: 'Vozilo', exact: true })).toBeVisible();
  await expect(page.locator('main app-vehicle-photo')).toHaveCount(0);
  await page.getByRole('combobox', { name: 'Vozilo', exact: true }).selectOption({ index: 1 });
  await expect(picture).toHaveJSProperty('naturalWidth', 1600);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page
    .getByRole('link', { name: /Plavi kombi/ })
    .first()
    .click();
  const edit = page.getByRole('link', { name: 'Uredi vozilo' });
  await edit.click();
  await photo(600);
  await save.click();
  await expect(picture).toHaveJSProperty('naturalWidth', 600);
  await expect(page.getByRole('button', { name: 'Povećaj fotografiju' })).toBeVisible();
  await edit.click();
  await page.getByRole('button', { name: 'Ukloni fotografiju' }).click();
  await save.click();
  await expect(edit).toBeVisible();
  await expect(page.getByText('Nema dospjelih ni skorih obveza.')).toBeVisible();
  await expect(page.locator('main app-vehicle-photo svg[data-body="van"]')).toBeVisible();
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.screenshot({
      path: test.info().outputPath('van-' + width + '.png'),
      fullPage: true,
    });
  }
});

test('korisnik uređuje profil i nakon promjene lozinke prijavljuje se samo novom', async ({
  page,
  browser,
}) => {
  const { email, password } = await registerOwner(page);
  const newPassword = 'Nova lozinka za test 456!';
  const name = page.getByLabel('Ime', { exact: true });
  const login = async (value: string) => {
    await page.getByLabel('E-mail adresa').fill(email);
    await page.getByLabel('Lozinka', { exact: true }).fill(value);
    await page.getByRole('button', { name: 'Prijavi se' }).click();
  };

  await login(password);
  await page.getByRole('link', { name: 'Moj profil' }).click();
  await expect(name).toHaveValue('Testni vlasnik');
  const nav = page.getByRole('navigation', { name: 'Glavna navigacija' });
  await expect(nav.getByText('Testni vlasnik')).toBeVisible();
  await expect(nav.getByText('Korisnik', { exact: true })).toBeVisible();
  const rejected = await page.request.patch('/api/v1/auth/me', {
    headers: { 'Sec-Fetch-Site': 'cross-site' },
    data: { name: 'Neodobrena promjena', email },
  });
  expect(rejected.status()).toBe(419);
  expect(await rejected.json()).toMatchObject({ error: { code: 'csrf_token_mismatch' } });
  await page.reload();
  await expect(name).toHaveValue('Testni vlasnik');

  await name.fill('Novo ime vlasnika');
  await page.getByRole('button', { name: 'Spremi profil' }).click();
  await expect(page.getByRole('status')).toHaveText('Profil je spremljen.');
  await expect(nav.getByText('Novo ime vlasnika')).toBeVisible();
  await page.reload();
  await expect(name).toHaveValue('Novo ime vlasnika');

  const current = page.getByLabel('Trenutačna lozinka');
  const other = await browser.newPage();
  await other.goto('/prijava');
  await other.getByLabel('E-mail adresa').fill(email);
  await other.getByLabel('Lozinka', { exact: true }).fill(password);
  await other.getByRole('button', { name: 'Prijavi se' }).click();
  await other.getByRole('link', { name: 'Moj profil' }).click();
  await expect(other.getByLabel('Ime', { exact: true })).toHaveValue('Novo ime vlasnika');
  const change = page.getByRole('button', { name: 'Promijeni lozinku' });
  await current.fill('Pogrešna lozinka');
  await page.getByLabel('Nova lozinka', { exact: true }).fill(newPassword);
  await page.getByLabel('Potvrdi novu lozinku').fill(newPassword);
  await change.click();
  await expect(current).toHaveAttribute('aria-invalid', 'true');
  await expect(current).toBeFocused();
  expect((await other.request.get('/api/v1/auth/me')).status()).toBe(200);
  await current.fill(password);
  await change.click();
  await expect(page.getByRole('status')).toHaveText('Lozinka je promijenjena.');
  expect((await page.request.get('/api/v1/auth/me')).status()).toBe(200);
  expect((await other.request.get('/api/v1/auth/me')).status()).toBe(401);
  await other.close();
  await page.getByRole('button', { name: 'Odjavi se' }).click();
  await expect(page).toHaveURL(/\/prijava$/);
  await expect(nav.getByRole('link', { name: 'Prijava' })).toBeVisible();
  await expect(nav.getByText('Novo ime vlasnika')).toHaveCount(0);
  await login(password);
  await expect(page.getByRole('alert')).toContainText('nisu ispravni');
  await expect(page.getByRole('alert')).toBeFocused();
  await login(newPassword);
  await page.getByRole('link', { name: 'Moj profil' }).click();
  await expect(name).toHaveValue('Novo ime vlasnika');
});

test('sesija štiti vozila od prijave do odjave', async ({ page, context }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/vozila');
  await expect(page.getByRole('alert')).toHaveText('Prijavi se za pristup.');
  const { email, password } = await registerOwner(page);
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
  await expect(page.getByRole('heading', { name: 'Pregled vozila' })).toBeVisible();
  const session = (await context.cookies()).find((cookie) => cookie.name === 'autodnevnik_session');
  expect(session?.httpOnly).toBe(true);
  expect(session?.sameSite).toBe('Lax');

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
  await page.getByRole('button', { name: 'Vozila', exact: true }).click();
  await page.getByRole('link', { name: 'Pregled', exact: true }).click();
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
  await expect(page.getByLabel('Država proizvodnje')).toHaveCount(0);
  await expect(page.getByText('Država proizvođača: Japan')).toBeVisible();
  await page.getByLabel('Marka').fill('Opel');
  await expect(page.getByText(/Provjeri marku.*Toyota/)).toBeVisible();
  await page.getByLabel('Marka').fill('Toyota');
  await expect(page.getByText(/Provjeri marku/)).toHaveCount(0);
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

  await expect(page.getByText('Euro 6d-TEMP')).toBeVisible();
  await identity.click();
  await expect(page.getByText('JTDBR32E720123456')).toBeVisible();
  await expect(page.getByText('Japan')).toBeVisible();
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

  await page
    .getByRole('navigation', { name: 'Prečaci vozila' })
    .getByRole('link', { name: 'Gorivo i punjenja' })
    .click();
  await page.getByRole('button', { name: 'Dodaj točenje' }).click();
  const livePrices = process.env['TEST_FUEL'] === '1';
  if (!livePrices) await page.getByLabel('Datum').fill('2025-01-02');
  await page.getByLabel('Kilometraža (km)').fill('2500');
  await page.getByLabel('Vrsta goriva').selectOption('eurosuper_95');
  const price = page.getByLabel('Cijena (€/l)');
  if (livePrices) {
    await page.getByLabel('Pronađi postaju').fill('Zagreb', { timeout: 15000 });
    await page.getByLabel('Postaja i proizvod').selectOption({ index: 1 });
    await expect(page.getByLabel('Postaja i proizvod').locator('option:checked')).toContainText(
      /· Zagreb ·/i,
    );
    await expect(price).toHaveValue(/^\d+,\d{3}$/);
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(
        page.getByRole('button', { name: width === 320 ? 'Otvori izbornik' : 'Suzi izbornik' }),
      ).toBeVisible();
      await page.screenshot({
        path: test.info().outputPath('fuel-' + width + '.png'),
        fullPage: true,
      });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
  } else {
    await price.fill('1,50');
  }
  await page.getByLabel('Količina (l)').fill('20');
  const paid = await page.getByLabel('Iznos (EUR)').inputValue();
  if (!livePrices) expect(paid).toBe('30,00');
  await page.getByRole('button', { name: 'Spremi zapis' }).click();
  await expect(page.getByRole('heading', { name: /Eurosuper 95 · 20 l/ })).toBeVisible();
  await expect(page.locator('.record-amount')).toHaveText(paid + ' €');
  await page.getByRole('button', { name: /Eurosuper 95 · 20 l/ }).click();
  await page.getByRole('button', { name: 'Uredi zapis' }).click();
  await expect(page.getByLabel('Vrsta goriva')).toHaveValue('eurosuper_95');
  await page.getByRole('button', { name: 'Odustani' }).click();
  await page.getByRole('link', { name: /Podaci o vozilu/ }).click();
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
