import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

test('odabir vozila razlikuje prosjek točenja i ručni unos kWh', async ({ page }) => {
  const vehicles = '**/api/v1/vehicles';
  await page.route(vehicles, (route) =>
    route.fulfill({
      json: {
        data: [
          { id: 5, name: 'Gradski auto', energy_type: 'petrol' },
          { id: 6, name: 'Električni auto', energy_type: 'electricity' },
        ],
      },
    }),
  );
  await page.route(vehicles + '/*/trips', (route) => route.fulfill({ json: { data: [] } }));
  await page.route(vehicles + '/5/dashboard', (route) =>
    route.fulfill({ json: { data: { litres_per_100_km: 5.25 } } }),
  );
  await page.goto('/planer');
  await page.getByLabel('Vozilo', { exact: true }).selectOption('5');
  await page.getByRole('button', { name: 'Novi plan' }).click();
  const fuel = page.getByLabel('Potrošnja (l/100 km)');
  await expect(fuel).toHaveValue('5,25');
  await fuel.fill('6');
  await expect(fuel).toHaveValue('6');
  await page.getByRole('button', { name: 'Odustani' }).click();
  await page.getByLabel('Vozilo', { exact: true }).selectOption('6');
  await page.getByRole('button', { name: 'Novi plan' }).click();
  await expect(fuel).toHaveCount(0);
  await expect(page.getByLabel('Potrošnja (kWh/100 km)')).toHaveValue('');
  await expect(page.getByLabel('Cijena (€/kWh)')).toBeVisible();
});

for (const width of [320, 1280]) {
  test(`planer upozorava na stanje brojila u oba smjera na ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.route('**/api/v1/auth/me', (route) =>
      route.fulfill({
        json: { data: { id: 5, name: 'Putnik', email: 'test@example.test', role: 'user' } },
      }),
    );
    await page.route('**/api/v1/vehicles', (route) =>
      route.fulfill({ json: { data: [{ id: 8, name: 'Auto', energy_type: 'electricity' }] } }),
    );
    await page.route('**/vehicles/8/trips', (route) => route.fulfill({ json: { data: [] } }));
    await page.goto('/planer?vozilo=8');
    await page.getByRole('button', { name: 'Novi plan' }).click();
    await expect(page.getByLabel('Skupina vozila').locator('option')).toHaveText([
      'Odaberi za HAC',
      'IA (motocikl)',
      'I (osobni auto)',
      'II (auto s prikolicom)',
      'III (kamion s 2 osovine)',
      'IV (tegljač s poluprikolicom)',
    ]);
    await page.getByLabel('Druga ruta').check();
    const summary = page.getByRole('complementary', { name: 'Sažetak putovanja' });
    await page.getByLabel('Polazište').fill('Zagreb');
    await page.getByLabel('Odredište').fill('Zadar');
    await expect(summary).toContainText('Zagreb – Zadar');
    for (const name of ['Odlazak', 'Povratak']) {
      const section = page.getByRole('region', { name, exact: true });
      const distance = section.getByRole('textbox').first();
      await distance.fill('165600');
      await expect(summary).toContainText('165600 km');
      const confirm = section.getByRole('checkbox');
      await expect(confirm).toBeVisible();
      await expect(confirm).toHaveJSProperty('required', true);
      await expect(distance).toHaveAccessibleName(
        name === 'Odlazak' ? 'Udaljenost do odredišta (km)' : 'Udaljenost u povratku (km)',
      );
      await expect(distance).toHaveAccessibleDescription(/brojila/);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await distance.press('Tab');
      await expect(confirm).toBeFocused();
      await confirm.press('Space');
      await expect(confirm).toBeChecked();
      await distance.fill('165601');
      await expect(confirm).not.toBeChecked();
      await distance.fill('90,5');
      await expect(confirm).toHaveCount(0);
    }
  });

  test(`privatni planer putovanja na ${width} px`, async ({ page }) => {
    test.setTimeout(90_000);
    page.setDefaultTimeout(12_000);
    const live = process.env['TEST_HAC'] === '1';
    const email = `trip-${randomUUID()}@example.test`;
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    const field = (name: string) => page.getByLabel(name, { exact: true });
    const fits = async () =>
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/registracija');
    await field('Ime').fill('Testni putnik');
    await field('E-mail adresa').fill(email);
    await field('Lozinka').fill('Lozinka za test 234!');
    await field('Potvrdi lozinku').fill('Lozinka za test 234!');
    await button('Izradi račun').click();
    await page.getByRole('link', { name: 'Prijavi se', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Prijava', exact: true })).toBeVisible();
    await field('E-mail adresa').fill(email);
    await field('Lozinka').fill('Lozinka za test 234!');
    await expect(field('E-mail adresa')).toHaveValue(email);
    const login = page.waitForRequest('**/api/v1/auth/login');
    await button('Prijavi se').click();
    expect((await login).postDataJSON().email).toBe(email);
    await expect(page.getByRole('heading', { name: 'Pregled vozila' })).toBeVisible();
    if (width === 320) await page.getByRole('button', { name: 'Otvori izbornik' }).click();
    await page
      .getByRole('navigation', { name: 'Glavna navigacija' })
      .getByText('Planer putovanja')
      .click({ timeout: 5000 });
    await expect(page.getByText('Za planiranje putovanja dodaj vozilo.')).toBeVisible();
    await page.getByRole('link', { name: 'Dodaj vozilo' }).click();
    await field('Naziv').fill('Obiteljski auto');
    await field('Marka').fill('Renault');
    await field('Model').fill('Clio');
    await field('Godina proizvodnje').fill('2020');
    await field('Vrsta energije').selectOption('diesel');
    await field('Početna kilometraža (km)').fill('1000');
    await button('Spremi vozilo').click();
    await expect(page.getByRole('heading', { name: 'Obiteljski auto' })).toBeVisible();
    if (width === 320) await button('Otvori izbornik').click();
    await page.getByRole('link', { name: 'Planer putovanja' }).click();
    await expect(page.getByText('Još nema spremljenih planova.')).toBeVisible();
    await fits();
    await button('Novi plan').click();
    await field('Naziv plana').fill('Izlet u Split');
    await page.keyboard.press('Tab');
    await expect(field('Polazište')).toBeFocused();
    await field('Polazište').fill('Zagreb');
    await field('Odredište').fill('Split');
    await field('Potrošnja (l/100 km)').fill('5,2');
    await field('Cijena (€/l)').fill('1,50');
    await field('Udaljenost do odredišta (km)').fill('410');
    await page.getByRole('combobox', { name: 'Skupina vozila' }).selectOption('I');
    const pending = Promise.withResolvers<void>();
    await page.route(
      '**/vehicles/*/tolls',
      async (route) => {
        await pending.promise;
        await route.fulfill({ status: 503, json: { error: { message: 'Cjenik nije dostupan.' } } });
      },
      { times: 1 },
    );
    await button('Dodaj HAC dionicu').click();
    try {
      await expect(page.getByText('Učitavanje cjenika…')).toBeVisible();
      await fits();
    } finally {
      pending.resolve();
    }
    await expect(page.getByRole('alert')).toContainText('Cjenik');
    await expect(field('Udaljenost do odredišta (km)')).toHaveValue('410');
    await fits();
    let tollCents = 0;
    if (live) {
      await button('Ponovi dohvat').click();
      await page
        .getByRole('combobox', { name: 'Ulazna postaja' })
        .selectOption({ label: 'Zagreb' });
      await page
        .getByRole('combobox', { name: 'Izlazna postaja' })
        .selectOption({ label: 'Split (A1)' });
      const price = await page.getByText(/^HAC · \d+,\d{2}/).innerText();
      tollCents = Number(price.replace(/\D/g, ''));
      expect(tollCents).toBeGreaterThan(0);
    } else {
      await button('Ukloni dionicu').click();
    }
    await button('Dodaj ručnu cestarinu').click();
    await field('Opis cestarine').fill('Most');
    await field('Cestarina (€)').fill('10');
    await field('Druga ruta').check();
    await field('Udaljenost u povratku (km)').fill('390');
    await button('Bez cestarine').last().click();
    await button('Dodaj stavku').click();
    await field('Opis stavke').fill('Vinjeta');
    await field('Iznos (€)').fill('16');
    await button('Izračunaj').click();
    const total = page.getByRole('article').locator('header strong');
    const expected = (cents: number) => ((cents + tollCents) / 100).toFixed(2).replace('.', ',');
    await expect(total).toHaveText(expected(8840) + ' €');
    await expect(page.getByText(/Skupina I .*osobni auto/)).toBeVisible();
    await expect(page.getByText('16,00 €', { exact: true })).toBeVisible();
    await fits();
    await button('Spremi plan').click();
    await expect(page.getByText('Plan je spremljen.')).toBeVisible();
    await page.reload();
    await button('Izlet u Split').click();
    await expect(total).toHaveText(expected(8840) + ' €');
    await expect(page.getByText(/Skupina I .*osobni auto/)).toBeVisible();
    await expect(page.getByText('16,00 €', { exact: true })).toBeVisible();
    await fits();
    if (live && process.env['TRIP_SCREENSHOTS']) {
      await page.screenshot({ path: `../docs/faza-62-plan-${width}.png`, fullPage: true });
    }
    await button('Uredi plan').click();
    await field('Povratak istim putem').check();
    await expect(field('Udaljenost u povratku (km)')).toHaveCount(0);
    let returnCents = 0;
    if (live) {
      const rate = page
        .getByRole('region', { name: 'Povratak' })
        .getByText(/Split.*Zagreb/)
        .locator('strong');
      returnCents = Number((await rate.innerText()).replace(/\D/g, ''));
      expect(returnCents).toBeGreaterThan(0);
    }
    await fits();
    await button('Izračunaj').click();
    await expect(total).toHaveText(expected(9996 + returnCents) + ' €');
    await expect(page.locator('.dashboard-total dd')).toHaveText([
      expected(4198) + ' €',
      ((4198 + returnCents) / 100).toFixed(2).replace('.', ',') + ' €',
    ]);
    await button('Spremi izmjene').click();
    await expect(page.getByText('Plan je spremljen.')).toBeVisible();
    await button('Uredi plan').click();
    await expect(field('Povratak istim putem')).toBeChecked();
    await field('Cestarina (€)').fill('7');
    await button('Ukloni stavku').click();
    await field('Jedan smjer').check();
    await button('Izračunaj').click();
    await expect(total).toContainText(expected(3898));
    await button('Spremi izmjene').click();
    await expect(page.getByText('Plan je spremljen.')).toBeVisible();
    await button('Obriši plan').click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).not.toBeVisible();
    await button('Obriši plan').click();
    await button('Potvrdi brisanje').click();
    await expect(page.getByText('Još nema spremljenih planova.')).toBeVisible();
  });
}

test('isti put obrće redoslijed i provjerava povratnu cijenu', async ({ page }) => {
  await page.route('**/api/v1/auth/me', (r) =>
    r.fulfill({ json: { data: { id: 5, name: 'Putnik', role: 'user' } } }),
  );
  await page.route('**/api/v1/auth/csrf', (r) => r.fulfill({ status: 204 }));
  await page.route('**/api/v1/vehicles', (r) =>
    r.fulfill({ json: { data: [{ id: 8, name: 'Auto', energy_type: 'electricity' }] } }),
  );
  await page.route('**/vehicles/8/trips', (r) => r.fulfill({ json: { data: [] } }));
  await page.route('**/vehicles/8/tolls', (r) =>
    r.fulfill({
      json: {
        data: {
          sections: [
            { entry: 'Zagreb', exit: 'Split', highway: 'A1', prices: { I: '20.00', II: '30.00' } },
            { entry: 'Split', exit: 'Zagreb', highway: 'A1', prices: { I: '22.00' } },
          ],
        },
      },
    }),
  );
  await page.route('**/trips/estimate', (r) => r.fulfill({ status: 503 }));
  await page.goto('/planer?vozilo=8');
  await page.getByText('Novi plan', { exact: true }).click();
  await expect(page.getByLabel('Povratak istim putem')).toBeVisible();
  await page.getByLabel('Povratak istim putem').check();
  for (const [label, value] of Object.entries({
    'Naziv plana': 'Test',
    Polazište: 'Zagreb',
    Odredište: 'Split',
    Potrošnja: '16',
    'Cijena (€/kWh)': '0,4',
    'Udaljenost do odredišta': '410',
  }))
    await page.getByLabel(label).fill(value);
  await page.getByLabel('Skupina vozila').selectOption('II');
  await page.getByText('Dodaj HAC dionicu').click();
  await page.getByLabel('Ulazna postaja').selectOption('Zagreb');
  await page.getByLabel('Izlazna postaja').selectOption({ label: 'Split (A1)' });
  await page.getByText('Izračunaj').click();
  await expect(page.getByRole('alert')).toContainText('Povratak');
  await page.getByLabel('Skupina vozila').selectOption('I');
  await expect(page.getByText(/Split.*Zagreb.*22,00/)).toBeVisible();
  await page.getByText('Dodaj ručnu cestarinu').click();
  await page.getByLabel('Opis cestarine').fill('Most');
  await page.getByLabel('Cestarina (€)').fill('2');
  const request = page.waitForRequest('**/trips/estimate');
  await page.getByText('Izračunaj').click();
  expect((await request).postDataJSON().return).toEqual({
    km: '410',
    tolls: [
      { description: 'Most', amount_eur: '2' },
      { entry: 'Split', exit: 'Zagreb', highway: 'A1' },
    ],
  });
});
