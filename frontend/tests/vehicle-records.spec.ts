import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

test('vlasnik vodi evidencije vozila i nakon izmjene vidi točan zbroj', async ({ page }) => {
  test.setTimeout(60_000);
  const email = `records-${randomUUID()}@example.test`;
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/registracija');
  await page.getByLabel('Ime', { exact: true }).fill('Testni vlasnik evidencije');
  await page.getByLabel('E-mail adresa').fill(email);
  await page.getByLabel('Lozinka', { exact: true }).fill('Lozinka za test 234!');
  await page.getByLabel('Potvrdi lozinku').fill('Lozinka za test 234!');
  await page.getByRole('button', { name: 'Izradi račun' }).click();
  await expect(page.getByText('Račun je uspješno stvoren.')).toBeVisible();
  await page.goto('/prijava');
  await page.getByLabel('E-mail adresa').fill(email);
  await page.getByLabel('Lozinka', { exact: true }).fill('Lozinka za test 234!');
  await page.getByRole('button', { name: 'Prijavi se' }).click();
  await expect(page.getByRole('heading', { name: 'Pregled vozila' })).toBeVisible();

  await page.goto('/vozila/novo');
  await page.getByLabel('Naziv').fill('Auto s evidencijom');
  await page.getByLabel('Marka').fill('Renault');
  await expect(page.getByRole('button', { name: 'Dohvati podatke' })).toHaveCount(0);
  await page.getByLabel('Model', { exact: true }).fill('Zoe');
  await page.getByLabel('Godina proizvodnje').fill('2020');
  await page.getByLabel('Vrsta energije', { exact: true }).selectOption('electricity');
  await page.getByLabel('Početna kilometraža (km)').fill('1000');
  await page.getByRole('button', { name: 'Spremi vozilo' }).click();
  await expect(page.getByText('Nema zapisa', { exact: true })).toBeVisible();
  await expect(page.getByText('Nema dospjelih ni skorih obveza.')).toBeVisible();

  const pending = Promise.withResolvers<void>();
  await page.route(
    '**/api/v1/vehicles/*/records/services?*',
    async (route) => {
      await pending.promise;
      await route.fulfill({
        status: 503,
        json: { error: { message: 'Evidencije nisu dostupne.' } },
      });
    },
    { times: 1 },
  );
  try {
    await page.goto(new URL(page.url()).pathname + '/evidencije');
    await expect(page.getByText('Učitavanje evidencije…')).toBeVisible();
  } finally {
    pending.resolve();
  }
  await expect(page.getByRole('alert')).toHaveText('Evidencije nisu dostupne.');
  await page.getByRole('button', { name: 'Pokušaj ponovno' }).click();
  await expect(page.getByText('U ovoj evidenciji još nema zapisa.')).toBeVisible();
  await page.getByRole('button', { name: 'Dodaj zapis' }).click();
  await expect(page.getByLabel('Datum')).toBeFocused();
  await page.getByRole('button', { name: 'Spremi zapis' }).click();
  await expect(page.getByLabel('Datum')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByLabel('Datum')).toBeFocused();
  await page.setViewportSize({ width: 320, height: 900 });
  await page.getByLabel('Datum').fill('2026-04-04');
  await page.getByLabel('Kilometraža (km)').fill('1200');
  await page.getByLabel('Kilometraža (km)').focus();
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Iznos (EUR)')).toBeFocused();
  await page.getByLabel('Iznos (EUR)').fill('30.25');
  await page.getByLabel('Opis').fill('Zamjena filtra');
  await page.getByRole('button', { name: 'Spremi zapis' }).click();
  await expect(page.getByRole('heading', { name: 'Zamjena filtra' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

  const filters = page.getByRole('button', { name: 'Filtri i sortiranje' });
  await filters.click();
  const search = page.getByRole('searchbox');
  await search.fill('gume');
  await search.press('Enter');
  await expect(page.getByText('Nema zapisa koji odgovaraju filtrima.')).toBeVisible();
  await search.fill('filtra');
  await search.press('Enter');
  await expect(page.getByRole('heading', { name: 'Zamjena filtra' })).toBeVisible();
  await page.getByRole('button', { name: 'Punjenja' }).click();
  await expect(search).toHaveValue('');
  await expect(page.getByLabel('Vrsta goriva')).toHaveCount(0);
  await filters.click();
  await page.getByRole('button', { name: 'Dodaj zapis' }).click();
  await expect(page.getByLabel('Pun spremnik')).toHaveCount(0);
  await page.getByLabel('Datum').fill('2026-04-05');
  await page.getByLabel('Kilometraža (km)').fill('1250');
  await page.getByLabel('Iznos (EUR)').fill('4.75');
  await page.getByLabel('Količina (kWh)').fill('14.125');
  await page.getByRole('button', { name: 'Spremi zapis' }).click();
  await expect(page.getByRole('heading', { name: /14[,.]125 kWh/ })).toBeVisible();
  await expect(page.getByRole('definition').filter({ hasText: /1[.\s]?250 km/ })).toBeVisible();

  await page.getByRole('button', { name: 'Dodatni troškovi' }).click();
  const addExpense = page.getByRole('button', { name: 'Dodaj trošak' });
  await expect(addExpense).toBeVisible();
  await addExpense.click();
  await expect(page.getByLabel('Datum')).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.getByLabel('Datum').fill('2026-04-06');
  await page.getByLabel('Kategorija').selectOption('parking');
  await page.getByLabel('Iznos (EUR)').fill('5.20');
  await page.getByLabel('Opis').fill('Parking');
  await page.getByRole('button', { name: 'Spremi zapis' }).click();
  await expect(page.getByRole('heading', { name: 'Parking' })).toBeVisible();
  await expect(page.getByRole('definition').filter({ hasText: /40[,.]20/ })).toBeVisible();
  await page.getByRole('button', { name: 'Parking', exact: true }).click();
  await page.getByRole('button', { name: 'Uredi zapis' }).click();
  await page.getByLabel('Iznos (EUR)').fill('6.00');
  await page.getByRole('button', { name: 'Spremi zapis' }).click();
  await expect(page.getByRole('definition').filter({ hasText: /41[,.]00/ })).toBeVisible();

  await page.getByRole('button', { name: 'Parking', exact: true }).click();
  await page.getByText('Prilozi', { exact: true }).click();
  const upload = page.getByLabel('Odaberi datoteku');
  const attach = page.getByRole('button', { name: 'Priloži datoteku' });
  await upload.setInputFiles({
    name: 'racun.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('tekst'),
  });
  await attach.click();
  await expect(page.getByRole('alert')).toContainText('PDF, JPG');
  await upload.setInputFiles({
    name: 'račun.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4\n%%EOF'),
  });
  await attach.click();
  const download = page.waitForEvent('download');
  await page.getByRole('link', { name: 'račun.pdf' }).click();
  expect((await download).suggestedFilename()).toBe('račun.pdf');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.getByRole('button', { name: 'Obriši prilog' }).click();
  await page.getByRole('button', { name: 'Potvrdi brisanje priloga' }).click();
  await expect(page.getByText('Nema priloga.')).toBeVisible();
  await page.getByText('Prilozi', { exact: true }).click();
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.screenshot({
      path: test.info().outputPath('expenses-' + width + '.png'),
      fullPage: true,
    });
  }
  await page.setViewportSize({ width: 320, height: 900 });
  await expect(page.locator('time')).toHaveText('06.04.2026.');
  const remove = page.getByRole('button', { name: 'Obriši zapis' });
  const dialog = page.getByRole('dialog', { name: 'Obrisati zapis?' });
  await remove.click();
  await expect(dialog.getByRole('button', { name: 'Odustani' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(remove).toBeFocused();
  await remove.click();
  await dialog.getByRole('button', { name: 'Potvrdi brisanje' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText('U ovoj evidenciji još nema zapisa.')).toBeVisible();
  await expect(page.getByRole('definition').filter({ hasText: /35[,.]00/ })).toBeVisible();
  await page.getByRole('link', { name: 'Natrag na vozilo' }).click();
  await expect(page.getByText('04.04.2026.')).toBeVisible();
  await expect(page.getByText('250 km', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Otvori izbornik' }).click();
  await page
    .getByRole('navigation', { name: 'Glavna navigacija' })
    .getByRole('link', { name: 'Statistika' })
    .click();
  await expect(page.getByRole('heading', { name: 'Pregled troškova' })).toBeVisible();
  await expect(page.getByText(/14[,.]125 kWh/)).toBeVisible();
  await page.getByLabel('Od datuma').fill('2026-04-05');
  await page.getByRole('button', { name: 'Prikaži razdoblje' }).click();
  await expect(page.locator('.dashboard-total')).toContainText(/4[,.]75/);
  await page.getByLabel('Do datuma').fill('2026-04-04');
  await page.getByRole('button', { name: 'Prikaži razdoblje' }).click();
  await expect(page.getByRole('alert')).toContainText('Provjeri završni datum');
  await page.getByRole('button', { name: 'Sve vrijeme' }).click();
  await expect(page.locator('.dashboard-total')).toContainText(/35[,.]00/);
  await page.getByRole('button', { name: 'Otvori izbornik' }).click();
  await page.getByRole('link', { name: 'Podsjetnici' }).click();
  await page.getByRole('button', { name: 'Dodaj podsjetnik' }).click();
  await expect(page.getByLabel('Naziv podsjetnika')).toBeFocused();
  await page.getByLabel('Naziv podsjetnika').fill('Registracija');
  await page.getByRole('button', { name: 'Spremi podsjetnik' }).click();
  await expect(page.getByText('Unesi datum ili kilometražu.').first()).toBeVisible();
  await page.getByLabel('Rok (km)').fill('1250');
  await page.getByRole('button', { name: 'Spremi podsjetnik' }).click();
  await expect(page.getByText('Dospjelo · kilometraža')).toBeVisible();
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.screenshot({
      path: test.info().outputPath('dashboard-' + width + '.png'),
      fullPage: true,
    });
  }
  await page.goto('/');
  const main = page.getByRole('main');
  await expect(main.getByRole('link', { name: /Punjenje.*4,75/ })).toBeVisible();
  await main.getByRole('link', { name: /Registracija.*Dospjelo/ }).click();
  await expect(main.getByRole('heading', { name: 'Podsjetnici', level: 1 })).toBeVisible();
  await expect(main.getByLabel('Od datuma')).toHaveCount(0);
  await page.getByRole('button', { name: 'Označi dovršenim' }).click();
  await expect(page.getByText('Dovršeno', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Ponovno otvori' }).click();
  await page.getByRole('button', { name: 'Registracija', exact: true }).click();
  await page.getByRole('button', { name: 'Uredi podsjetnik' }).click();
  await page.getByLabel('Rok (km)').fill('2250');
  await page.getByRole('button', { name: 'Spremi podsjetnik' }).click();
  await expect(page.getByText('Uskoro', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Registracija', exact: true }).click();
  await page.getByRole('button', { name: 'Obriši podsjetnik' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Potvrdi brisanje' }).click();
  await expect(page.getByText('Nema podsjetnika za ovo vozilo.')).toBeVisible();
});

test('dugi opisi, stranice i oporavak dodatnih troškova', async ({ page }) => {
  const base = '**/api/v1/vehicles/7';
  await page.route(base, (route) =>
    route.fulfill({ json: { data: { id: 7, name: 'Probno vozilo', energy_type: 'petrol' } } }),
  );
  await page.route(base + '/dashboard**', (route) =>
    route.fulfill({
      json: {
        data: {
          current_odometer_km: 900,
          services_eur: '0.00',
          expenses_eur: '210.00',
          total_cost_eur: '210.00',
        },
      },
    }),
  );
  await page.route(base + '/records/services?*', (route) =>
    route.fulfill({ json: { data: [], meta: { page: 1, last_page: 1 } } }),
  );
  await page.route(base + '/records/expenses?*', (route) => {
    const current = Number(new URL(route.request().url()).searchParams.get('page'));
    const data = Array.from({ length: current === 1 ? 20 : 1 }, (_, i) => ({
      id: i + 1,
      occurred_on: '2026-04-06',
      description: current === 2 ? 'Zadnji trošak' : i === 0 ? 'A'.repeat(500) : 'Parking ' + i,
      category: 'parking',
      amount_eur: '10.00',
      odometer_km: null,
    }));
    return route.fulfill({
      json: { data, meta: { page: current, last_page: 2, per_page: 20, total: 21 } },
    });
  });
  await page.route(
    base + '/records/expenses?*',
    (route) =>
      route.fulfill({ status: 503, json: { error: { message: 'Troškovi nisu dostupni.' } } }),
    { times: 1 },
  );
  await page.route('**/api/v1/auth/csrf', (route) => route.fulfill({ status: 204 }));
  await page.route(base + '/records/expenses', (route) =>
    route.fulfill({
      status: 422,
      json: {
        error: { message: 'Provjeri označena polja.', fields: { amount_eur: ['Unesi iznos.'] } },
      },
    }),
  );
  await page.goto('/vozila/7/evidencije');
  await expect(page.getByText('U ovoj evidenciji još nema zapisa.')).toBeVisible();
  const expenses = page.getByRole('button', { name: 'Dodatni troškovi' });
  const add = page.getByRole('button', { name: 'Dodaj trošak' });
  await expenses.press('Enter');
  await expect(page.getByRole('alert')).toHaveText('Troškovi nisu dostupni.');
  await page.getByRole('button', { name: 'Pokušaj ponovno' }).press('Enter');
  await expect(page.getByText('Stranica 1 od 2')).toBeVisible();
  await expect(add).toBeFocused();
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await expenses.hover();
    await expect(expenses).toHaveCSS('background-color', 'rgb(15, 52, 96)');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    const row = page.locator('tbody tr').first();
    await expect(row.getByRole('heading')).toHaveText('A'.repeat(500));
    const amount = row.locator('.record-amount');
    await expect(amount).toHaveText('10,00 €');
    await expect(amount).toHaveCSS('font-variant-numeric', 'tabular-nums');
    await expect(amount).toHaveCSS('text-align', width === 320 ? 'left' : 'right');
    const layout = await row.evaluate((item) => {
      const [description, price, actions] = Array.from(
        item.querySelectorAll('th,.record-amount,td:last-child'),
        (child) => child.getBoundingClientRect(),
      );
      return {
        stacked: description.bottom <= price.top && actions.right <= description.right,
        inline: description.right <= price.left && price.right <= actions.left,
      };
    });
    expect(width === 320 ? layout.stacked : layout.inline).toBe(true);
    await add.press('Enter');
    await expect(page.getByLabel('Datum')).toBeFocused();
    await page.getByLabel('Datum').fill('2026-04-06');
    await page.getByLabel('Kategorija').selectOption('parking');
    await page.getByLabel('Opis').fill('Garaža');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Spremi zapis' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByLabel('Iznos (EUR)')).toHaveAccessibleDescription('Unesi iznos.');
    await expect(page.getByLabel('Iznos (EUR)')).toBeFocused();
    await expect(page.getByLabel('Opis')).toHaveValue('Garaža');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.getByRole('button', { name: 'Odustani' }).press('Enter');
    await expect(add).toBeFocused();
  }
  await page.getByRole('button', { name: 'Sljedeća' }).press('Enter');
  await expect(page.getByText('Zadnji trošak')).toBeVisible();
  await expect(add).toBeFocused();
  await page.getByRole('button', { name: 'Prethodna' }).click();
  await expect(page.getByText('Stranica 1 od 2')).toBeVisible();
  await expect(add).toBeFocused();
});

test('statistika razlikuje potrošnju od nedovoljno podataka i omogućuje ponovni dohvat', async ({
  page,
}) => {
  const base = '**/api/v1/vehicles/8';
  await page.route('**/api/v1/vehicles', (route) =>
    route.fulfill({
      json: {
        data: [{ id: 8, name: 'Testni benzinac', energy_type: 'petrol', initial_odometer_km: 0 }],
      },
    }),
  );
  const pending = Promise.withResolvers<void>();
  await page.route(base + '/dashboard**', (route) =>
    route.fulfill({
      json: {
        data: {
          total_cost_eur: '45.00',
          services_eur: '0.00',
          energy_eur: '45.00',
          expenses_eur: '0.00',
          charged_kwh: null,
          litres_per_100_km: route.request().url().includes('from=') ? null : 5.25,
          current_odometer_km: 1000,
          reminders: [],
        },
      },
    }),
  );
  await page.route(
    base + '/dashboard?history=1',
    async (route) => {
      await pending.promise;
      await route.fulfill({ status: 503, json: { error: { message: 'Pregled nije dostupan.' } } });
    },
    { times: 1 },
  );
  await page.goto('/vozila/statistika?vozilo=8');
  try {
    await expect(page.getByText('Učitavanje pregleda…')).toBeVisible();
  } finally {
    pending.resolve();
  }
  await expect(page.getByRole('alert')).toHaveText('Pregled nije dostupan.');
  await page.getByRole('button', { name: 'Pokušaj ponovno' }).click();
  await expect(page.getByText(/5[,.]25 l\/100 km/)).toBeVisible();
  await page.getByLabel('Od datuma').fill('2026-04-04');
  await page.getByRole('button', { name: 'Prikaži razdoblje' }).click();
  await expect(page.getByText(/Nema dovoljno podataka/)).toBeVisible();
  await expect(page.getByText(/l\/100 km/)).toHaveCount(0);
});

for (const width of [320, 1280]) {
  test(`cijena na postaji i ručni izračun na ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const base = '**/api/v1/vehicles/9';
    await page.route('**/api/v1/auth/me', (route) =>
      route.fulfill({ json: { data: { id: 5, role: 'user', name: 'Ana' } } }),
    );
    await page.route(base, (route) =>
      route.fulfill({ json: { data: { id: 9, energy_type: 'petrol', name: 'Auto' } } }),
    );
    await page.route(base + '/dashboard**', (route) =>
      route.fulfill({
        json: {
          data: {
            current_odometer_km: 0,
            services_eur: '0.00',
            expenses_eur: '0.00',
            energy_eur: '0.00',
            total_cost_eur: '0.00',
          },
        },
      }),
    );
    await page.route(base + '/records/*?*', (route) =>
      route.fulfill({ json: { data: [], meta: { page: 1, last_page: 1 } } }),
    );
    await page.route(base + '/fuel-prices', (route) =>
      route.fulfill({
        json: {
          data: {
            updated_at: new Date().toISOString(),
            offers: [
              {
                station: 'Omiš · Postaja · Splitska 1',
                product: 'Super 95',
                fuel_grade: 'eurosuper_95',
                price_eur: '1.600',
              },
              {
                station: 'Split · Test · Ulica 1',
                product: 'Super 95',
                fuel_grade: 'eurosuper_95',
                price_eur: '1.500',
              },
            ],
          },
        },
      }),
    );
    await page.route(base + '/fuel-prices', (route) => route.fulfill({ status: 503 }), {
      times: 1,
    });
    await page.goto('/vozila/9/evidencije');
    await page.getByRole('button', { name: 'Točenja goriva' }).click();
    await page.getByRole('button', { name: 'Dodaj zapis' }).click();
    const grade = page.getByLabel('Vrsta goriva');
    await grade.selectOption('eurosuper_95', { timeout: 3000 });
    await expect(grade.locator('option[value="eurodiesel"]')).toHaveCount(0);
    const price = page.getByLabel('Cijena (€/l)');
    const amount = page.getByLabel('Iznos (EUR)');
    const quantity = page.getByLabel('Količina (l)');
    await expect(page.getByText(/Cjenik nije dostupan/)).toBeVisible();
    await price.fill('1,505');
    await quantity.fill('1');
    await expect(amount).toHaveValue('1,51');
    await amount.fill('30.10');
    await expect(quantity).toHaveValue('20,000');
    await page.getByRole('button', { name: 'Ponovi dohvat' }).click();
    await page.getByLabel('Pronađi postaju').fill('split');
    await page.getByLabel('Postaja i proizvod').selectOption({ index: 1 });
    await expect(price).toHaveValue('1,500');
    await expect(quantity).toHaveValue('20,067');
    await quantity.fill('12.5');
    await expect(amount).toHaveValue('18,75');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.getByLabel('Datum').fill('2025-01-02');
    await expect(price).toHaveValue('');
    await expect(amount).toHaveValue('');
    await expect(page.getByLabel('Postaja i proizvod')).toHaveCount(0);
    await amount.fill('25');
    await expect(price).toHaveValue('2,000');
    await price.fill('0');
    await expect(page.getByText(/Unesi pozitivnu cijenu/)).toBeVisible();
    await price.fill('2');
    await expect(page.getByText(/Unesi pozitivnu cijenu/)).toHaveCount(0);
  });
}
