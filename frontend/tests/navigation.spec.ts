import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('**/api/v1/articles', (route) => route.fulfill({ json: { data: [] } }));
  await page.route('**/api/v1/auth/csrf', (route) => route.fulfill({ status: 204 }));
});

test('posjetitelj dolazi do registracije preko prijave', async ({ page }) => {
  await page.route('**/api/v1/auth/me', (route) => route.fulfill({ status: 401 }));

  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Glavna navigacija' });
  await expect(nav.getByRole('link', { name: 'Prijava' })).toBeVisible();
  await expect(nav.getByRole('link')).toHaveText(['Početna', 'Vijesti i savjeti', 'Prijava']);
  await expect(page.getByRole('link', { name: 'Otvori račun' })).toBeVisible();
  await nav.getByRole('link', { name: 'Prijava' }).click();
  await expect(page.getByText('Nemate račun?', { exact: false })).toBeVisible();
  await page.getByRole('link', { name: 'Registrirajte se' }).click();
  await expect(page.getByRole('heading', { name: 'Registracija' })).toBeVisible();
});

for (const width of [320, 1280]) {
  test(`Prijava je čitljiva pri prelasku mišem na ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.route('**/api/v1/auth/me', (route) => route.fulfill({ status: 401 }));
    for (const path of ['/', '/prijava']) {
      await page.goto(path);
      if (width === 320) await page.getByRole('button', { name: 'Otvori izbornik' }).press('Enter');
      const login = page.getByRole('navigation').getByRole('link', { name: 'Prijava' });
      await login.hover();
      await expect(login).toHaveCSS('color', 'rgb(26, 26, 46)');
      await expect(login).toHaveCSS('background-color', 'rgb(231, 174, 90)', { timeout: 1000 });
    }
  });
}

for (const role of ['user', 'editor', 'admin'] as const) {
  test(`navigacija za ulogu ${role} prikazuje samo dopuštene radnje`, async ({ page }) => {
    const roles = { user: 'Korisnik', editor: 'Urednik', admin: 'Administrator' };

    await page.route('**/api/v1/auth/me', (route) =>
      route.fulfill({ json: { data: { id: 8, name: 'Ana Horvat', role } } }),
    );
    await page.route('**/api/v1/vehicles', (r) => r.fulfill({ json: { data: [] } }));
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Glavna navigacija' });
    await expect(nav.getByText('Ana Horvat')).toBeVisible();
    await expect(nav.getByText(roles[role], { exact: true })).toBeVisible();
    await nav.getByRole('button', { name: 'Vozila', exact: true }).click();
    await expect(nav.getByRole('link', { name: 'Pregled', exact: true })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Planer putovanja' })).toBeVisible();
    await expect(nav.getByRole('button', { name: 'Odjavi se' })).toBeVisible();
    await expect(
      page.getByRole('link', { name: /Otvori račun|Prijava|Registracija|O projektu/ }),
    ).toHaveCount(0);
    await expect(nav.getByText('Uredništvo', { exact: true })).toHaveCount(role === 'user' ? 0 : 1);
    await expect(nav.getByText('Admin', { exact: true })).toHaveCount(role === 'admin' ? 1 : 0);
  });
}

test('sužavanje na ikone i otvaranje administratorskih poveznica', async ({ page }) => {
  await page.route('**/api/v1/auth/me', (route) =>
    route.fulfill({ json: { data: { id: 8, name: 'Ana Horvat', role: 'admin' } } }),
  );
  await page.route('**/api/v1/vehicles', (r) => r.fulfill({ json: { data: [] } }));
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Glavna navigacija' });
  const admin = nav.getByRole('button', { name: 'Admin', exact: true });
  await expect(admin).toBeVisible();
  const width = await nav.evaluate((element) => element.clientWidth);
  await page.getByRole('button', { name: 'Suzi izbornik' }).press('Enter');
  await expect(page.getByRole('button', { name: 'Proširi izbornik' })).toBeVisible();
  expect(await nav.evaluate((element) => element.clientWidth)).toBeLessThan(width);
  await expect(nav.getByRole('link', { name: 'Moj profil' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Planer putovanja' })).toBeVisible();
  await admin.click();
  await expect(admin).toHaveAttribute('aria-expanded', 'true');
  await expect(nav.getByRole('link', { name: 'Korisnici' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Kategorije' })).toBeVisible();
  await admin.press('Space');
  await expect(nav.getByRole('link', { name: 'Korisnici' })).toBeHidden();
});

test('odjava s mobitela čuva korisnika nakon greške i nakon uspjeha zatvara izbornik', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });

  await page.route('**/api/v1/auth/me', (route) =>
    route.fulfill({ json: { data: { id: 8, name: 'Ana Horvat', role: 'editor' } } }),
  );
  await page.route('**/api/v1/auth/logout', (route) => route.fulfill({ status: 204 }));
  await page.route('**/api/v1/auth/logout', (route) => route.fulfill({ status: 503 }), {
    times: 1,
  });
  await page.route('**/api/v1/vehicles', (r) => r.fulfill({ json: { data: [] } }));
  await page.goto('/');
  const open = page.getByRole('button', { name: 'Otvori izbornik' });
  await open.click();
  const drawer = page.getByRole('dialog');
  await drawer.getByRole('link', { name: 'Početna', exact: true }).click();
  await expect(drawer).toBeHidden();
  await open.click();
  const logout = drawer.getByRole('button', { name: 'Odjavi se' });
  await logout.click();
  await expect(drawer.getByRole('alert')).toBeVisible();
  await expect(drawer.getByText('Ana Horvat')).toBeVisible();
  await logout.click();
  await expect(page).toHaveURL(/\/prijava$/);
  await expect(drawer).toBeHidden();
  await open.click();
  await expect(drawer.getByRole('link', { name: 'Prijava' })).toBeVisible();
  await expect(drawer.getByText('Ana Horvat')).toHaveCount(0);
});

test('istek sesije uklanja privatne poveznice iz izbornika', async ({ page }) => {
  await page.route('**/api/v1/auth/me', (route) =>
    route.fulfill({ json: { data: { id: 8, name: 'Ana Horvat', role: 'admin' } } }),
  );
  await page.route('**/api/v1/vehicles', (route) => route.fulfill({ status: 401 }));
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Glavna navigacija' });
  await expect(page.getByRole('heading', { name: 'AutoDnevnik' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Prijava' })).toBeVisible();
  await expect(nav.getByText('Ana Horvat')).toHaveCount(0);
  await expect(nav.getByRole('button', { name: 'Admin' })).toHaveCount(0);
});

test('prvi unos e-maila ostaje nakon otvaranja prijave', async ({ page }) => {
  await page.route('**/api/v1/auth/me', (route) => route.fulfill({ status: 401 }));
  await page.goto('/registracija');
  const email = 'prvi@example.test';
  await page.evaluate((value) => {
    const observer = new MutationObserver(() => {
      const input = document.querySelector<HTMLInputElement>('#login-email:enabled');
      if (!input) return;
      observer.disconnect();
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    observer.observe(document.body, { childList: true, subtree: true, attributes: true });
  }, email);
  await page.getByRole('navigation').getByRole('link', { name: 'Prijava' }).click();
  await page.getByLabel('Lozinka', { exact: true }).fill('Testna lozinka');
  await expect(page.getByLabel('E-mail adresa')).toHaveValue(email);
});

test('istek sesije pri prvom učitavanju vozila uklanja prijavljeni račun', async ({ page }) => {
  const nav = page.getByRole('navigation');
  const vehicles = page.waitForRequest('**/api/v1/vehicles');
  await page.route('**/api/v1/auth/me', async (route) => {
    await vehicles;
    await route.fulfill({ json: { data: { id: 8, name: 'Ana Horvat', role: 'user' } } });
  });
  await page.route('**/api/v1/vehicles', async (route) => {
    await expect(nav.getByText('Ana Horvat')).toBeVisible();
    await route.fulfill({ status: 401 });
  });
  await page.goto('/vozila');
  await expect(page.getByRole('main').getByText('Prijavi se')).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Prijava' })).toBeVisible();
});

test('odjava je dostupna i kada dohvat profila ne uspije', async ({ page }) => {
  await page.route('**/api/v1/auth/me', (route) => route.fulfill({ status: 500 }));
  await page.route('**/api/v1/vehicles', (route) => route.fulfill({ json: { data: [] } }));
  await page.route('**/api/v1/auth/logout', (route) => route.fulfill({ status: 204 }));
  await page.goto('/vozila');
  await expect(page.getByText('Još nemaš dodanih vozila.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ponovi dohvat računa' })).toBeVisible();
  const logout = page.getByRole('button', { name: 'Odjavi se' });
  await expect(logout).toBeVisible();
  await logout.click();
  await expect(page).toHaveURL(/\/prijava$/);
});

test('oduzeta uloga uklanja administratorske poveznice bez odjave', async ({ page }) => {
  let role = 'admin';
  await page.route('**/api/v1/auth/me', (route) =>
    route.fulfill({ json: { data: { id: 8, name: 'Ana Horvat', role } } }),
  );
  await page.route('**/api/v1/admin/users*', (route) =>
    route.fulfill({
      status: 403,
      json: { error: { code: 'forbidden', message: 'Pristup odbijen.' } },
    }),
  );
  await page.route('**/api/v1/vehicles', (r) => r.fulfill({ json: { data: [] } }));
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Glavna navigacija' });
  await nav.getByRole('button', { name: 'Admin' }).click();
  role = 'user';
  await nav.getByRole('link', { name: 'Korisnici' }).click();
  await expect(nav.getByText('Korisnik', { exact: true })).toBeVisible();
  await expect(nav.getByRole('button', { name: 'Admin' })).toHaveCount(0);
  await expect(nav.getByRole('link', { name: 'Uredništvo' })).toHaveCount(0);
  await expect(nav.getByText('Ana Horvat')).toBeVisible();
});

for (const width of [320, 1280]) {
  test(`pregled vozila i promjena vozila u statistici na ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.route('**/api/v1/auth/me', (r) =>
      r.fulfill({ json: { data: { id: 1, name: 'Ana', role: 'user' } } }),
    );
    await page.route('**/api/v1/vehicles', (r) =>
      r.fulfill({
        json: {
          data: [
            { id: 1, name: 'Clio', make: 'Renault', model: 'Clio', energy_type: 'diesel' },
            { id: 2, name: 'Zoe', make: 'Renault', model: 'Zoe', energy_type: 'electricity' },
          ],
        },
      }),
    );
    await page.route('**/vehicles/*/dashboard*', (r) => {
      const electric = r.request().url().includes('/2/');
      const month = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Zagreb' })
        .format(new Date())
        .slice(0, 7);
      const amount = electric ? '20.00' : '10.00';
      return r.fulfill({
        json: {
          data: {
            current_odometer_km: 1400,
            total_cost_eur: amount,
            services_eur: amount,
            expenses_eur: '0.00',
            energy_eur: '0.00',
            charged_kwh: electric ? '15.000' : null,
            litres_per_100_km: electric ? null : 5.4,
            reminders: [],
            recent: [],
            consumption: electric
              ? []
              : [
                  { date: '2026-04-04', litres_per_100_km: 5.1 },
                  { date: '2026-04-20', litres_per_100_km: 6.4 },
                  { date: '2026-05-01', litres_per_100_km: 4.7 },
                ],
            monthly: [{ month, services_eur: amount, expenses_eur: '0.00', energy_eur: '0.00' }],
          },
        },
      });
    });
    await page.goto('/');
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Pregled vozila' })).toBeVisible();
    await expect(main).toContainText('30,00');
    await main.getByRole('combobox', { name: 'Vozilo', exact: true }).selectOption('2');
    await expect(main).not.toContainText('30,00');
    await expect(main).toContainText('20,00');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.screenshot({
      path: test.info().outputPath('overview-' + width + '.png'),
      fullPage: true,
    });
    if (width === 320) await page.getByRole('button', { name: 'Otvori izbornik' }).click();
    const nav = page.getByRole('navigation', { name: 'Glavna navigacija' });
    await nav.getByRole('button', { name: 'Vozila', exact: true }).press('Enter');
    await nav.getByRole('link', { name: 'Statistika' }).click();
    await expect(main.getByRole('heading', { name: 'Statistika', exact: true })).toBeVisible();
    await expect(main.getByText('Mjesečni troškovi', { exact: true })).toBeVisible();
    await expect(main.getByRole('combobox', { name: 'Vozilo', exact: true })).toHaveValue('2');
    await expect(main).toContainText('15 kWh');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await main.getByRole('combobox', { name: 'Vozilo', exact: true }).selectOption('1');
    await expect(main.getByRole('img', { name: /Kretanje potrošnje/ })).toBeVisible();
    await main.getByText('Prikaži mjerenja').press('Enter');
    await expect(main).toContainText('5,10 l/100 km');
    await page.screenshot({
      path: test.info().outputPath('statistics-' + width + '.png'),
      fullPage: true,
    });
    await page.goto('/?vozilo=2');
    await page.route('**/vehicles/2/records-summary', (r) =>
      r.fulfill({ json: { data: { current_odometer_km: 1400, total_cost_eur: '20.00' } } }),
    );
    await page.route('**/vehicles/2/records/expenses*', (r) =>
      r.fulfill({ json: { data: [], meta: { page: 1, last_page: 1 } } }),
    );
    await main.getByRole('link', { name: 'Trošak', exact: true }).click();
    await expect(main.getByLabel('Kategorija')).toBeVisible();
    await expect(main.getByRole('combobox', { name: 'Vozilo', exact: true })).toHaveValue('2');
    await main.getByRole('button', { name: 'Odustani' }).click();
    await main.getByText('Grafovi svih troškova').click();
    await expect(main.getByText('Udjeli kategorija')).toBeVisible();
    await main.locator('.bars summary').first().press('Enter');
    await expect(main.locator('.amount').first()).toContainText('20,00');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}
