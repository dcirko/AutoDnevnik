import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('**/api/v1/articles', (route) => route.fulfill({ json: { data: [] } }));
  await page.route('**/api/v1/auth/csrf', (route) => route.fulfill({ status: 204 }));
});

test('kartice vozila razlikuju karoserije i otvaraju profil', async ({ page }) => {
  const bodies = [
    'sedan',
    'wagon',
    'suv',
    'hatchback',
    'coupe',
    'convertible',
    'mpv',
    'pickup',
    'van',
    'liftback',
    null,
    'other',
  ];
  const cars = bodies.map((body_type, i) => ({
    id: i + 1,
    body_type,
    make: 'Auto',
    model: 'Model',
    name: 'Vozilo ' + (i + 1),
    production_year: 2020,
    energy_type: 'petrol',
    current_odometer_km: 12345,
    has_photo: false,
  }));
  await page.route('**/api/v1/auth/me', (r) =>
    r.fulfill({ json: { data: { id: 1, role: 'user', name: 'Ana' } } }),
  );
  let visibleCars = cars;
  await page.route('**/api/v1/vehicles', (r) => r.fulfill({ json: { data: visibleCars } }));
  await page.route('**/api/v1/vehicles/1', (r) => r.fulfill({ json: { data: cars[0] } }));
  await page.route('**/api/v1/vehicles/1/dashboard', (r) => r.fulfill({ status: 503 }));
  await page.route('**/api/v1/vehicles/1/records/services?*', (r) =>
    r.fulfill({ json: { data: [] } }),
  );
  await page.goto('/vozila');
  const icons = page.locator('main svg[data-body]');
  await expect(icons).toHaveCount(bodies.length);
  expect(
    await icons.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-body'))),
  ).toEqual(bodies.map((body) => body ?? 'other'));
  await page.setViewportSize({ width: 1600, height: 900 });
  const photo = page.locator('main app-vehicle-photo').first();
  const fullRowWidth = await photo.evaluate((element) => element.clientWidth);
  for (const count of [1, 2]) {
    visibleCars = cars.slice(0, count);
    await page.reload();
    await expect(icons).toHaveCount(count);
    await page.screenshot({ path: test.info().outputPath('vehicles-' + count + '.png') });
    expect(await photo.evaluate((element) => element.clientWidth)).toBe(fullRowWidth);
  }
  visibleCars = cars;
  await page.reload();
  await expect(icons).toHaveCount(bodies.length);
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.screenshot({
      path: test.info().outputPath('cards-' + width + '.png'),
      fullPage: true,
    });
  }
  await page
    .getByRole('main')
    .getByRole('listitem')
    .first()
    .click({ position: { x: 50, y: 50 } });
  await expect(page.getByRole('heading', { name: 'Vozilo 1', exact: true })).toBeVisible();
  const shortcuts = page.getByRole('navigation', { name: 'Prečaci vozila' });
  for (const [title, path] of [
    ['Servisi', 'servisi'],
    ['Gorivo i punjenja', 'gorivo'],
    ['Troškovi', 'troskovi'],
    ['Statistika', 'statistika'],
  ]) {
    await expect(shortcuts.getByRole('link', { name: title })).toHaveAttribute(
      'href',
      '/vozila/' + path + '?vozilo=1',
    );
  }
});

for (const width of [320, 1440]) {
  test(`Detalji servisa i bočni obrazac na ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.route('**/api/v1/auth/me', (r) =>
      r.fulfill({ json: { data: { id: 1, name: 'Ana', role: 'user' } } }),
    );
    await page.route('**/api/v1/vehicles', (r) =>
      r.fulfill({
        json: { data: [{ id: 7, name: 'Golf', make: 'VW', model: 'Golf', energy_type: 'petrol' }] },
      }),
    );
    await page.route('**/vehicles/7/dashboard*', (r) =>
      r.fulfill({
        json: {
          data: {
            current_odometer_km: 12500,
            total_cost_eur: '145.00',
            services_eur: '120.00',
            reminders: [],
          },
        },
      }),
    );
    await page.route('**/vehicles/7/records/services?*', (r) =>
      r.fulfill({
        json: {
          data: [
            {
              id: 5,
              description: 'Mali servis',
              workshop: 'Radionica',
              occurred_on: '2026-03-01',
              odometer_km: 12200,
              amount_eur: '120.00',
            },
          ],
          meta: { page: 1, last_page: 1, total: 1 },
        },
      }),
    );
    await page.goto('/vozila/servisi?vozilo=7');
    const row = page.getByRole('button', { name: 'Mali servis' });
    await row.press('Enter');
    const panel = page.getByRole('dialog');
    await expect(panel).toContainText('Radionica');
    await expect(panel.getByText('Prilozi')).toBeVisible();
    await panel.getByRole('button', { name: 'Uredi zapis' }).click();
    await expect(panel.getByLabel('Opis')).toHaveValue('Mali servis');
    await expect(panel.getByLabel('Datum')).toBeFocused();
    expect(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.keyboard.press('Escape');
    await expect(panel).toHaveCount(0);
    await expect(row).toBeFocused();
    const date = page.locator('tbody td').filter({ hasText: '01.03.2026.' });
    await page.mouse.click(
      ...(await date.evaluate((cell): [number, number] => {
        cell.scrollIntoView({ block: 'center' });
        const rect = cell.getBoundingClientRect();
        return [rect.x + rect.width / 2, rect.y + rect.height / 2];
      })),
    );
    await expect(panel).toContainText('Radionica');
    await page.keyboard.press('Escape');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
  test(`Cijela kartica vijesti otvara članak i čuva filtre na ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.route('**/api/v1/auth/me', (r) => r.fulfill({ status: 401 }));
    await page.route('**/api/v1/categories', (r) => r.fulfill({ json: { data: [] } }));
    const article = {
      id: 9,
      title: 'Zimske gume',
      summary: 'Priprema za zimu',
      category: { name: 'Savjeti' },
      author: 'Ana',
      published_at: '2026-12-01',
      image: { url: '/favicon.ico', alt: 'Guma' },
    };
    await page.route('**/api/v1/articles?*', (r) =>
      r.fulfill({ json: { data: [article], meta: { page: 1, last_page: 1 } } }),
    );
    await page.route('**/api/v1/articles/9', (r) =>
      r.fulfill({ json: { data: { ...article, content_html: '<p>Tekst</p>' } } }),
    );
    await page.route('**/api/v1/articles', (r) => r.fulfill({ json: { data: [article] } }));
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Tvoj auto/ })).toBeVisible();
    await page.getByRole('article').click({ position: { x: 24, y: 24 } });
    await expect(page).toHaveURL(/vijesti\/9$/);
    await page.goto('/vijesti?q=gume');
    const card = page.getByRole('article');
    await expect(card).toHaveCount(1);
    expect(await card.locator('img').evaluate((img) => img.clientHeight)).toBeLessThan(350);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await card.click({ position: { x: 24, y: 24 } });
    await expect(page).toHaveURL(/vijesti\/9\?q=gume$/);
    await page.getByRole('link', { name: 'Sve vijesti i savjeti' }).press('Enter');
    await card.getByRole('link', { name: article.title }).press('Enter');
    await expect(page).toHaveURL(/vijesti\/9\?q=gume$/);
  });
}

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
    await expect(main.getByRole('link', { name: /Detalji vozila/ })).toHaveAttribute(
      'href',
      '/vozila/2',
    );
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

for (const width of [320, 1280]) {
  test(`profil vozila i promjena vozila u planeru na ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const cars = [
      {
        id: 7,
        name: 'Clio',
        make: 'Renault',
        model: 'Clio',
        initial_odometer_km: 1000,
        energy_type: 'diesel',
      },
      { id: 8, name: 'Zoe', energy_type: 'electricity' },
    ];
    const base = '**/api/v1/vehicles';
    await page.route('**/api/v1/auth/me', (r) =>
      r.fulfill({ json: { data: { id: 1, name: 'Ana', role: 'user' } } }),
    );
    await page.route(base, (r) => r.fulfill({ json: { data: cars } }));
    await page.route(base + '/7', (r) => r.fulfill({ json: { data: cars[0] } }));
    await page.route(base + '/*/trips', (r) => r.fulfill({ json: { data: [] } }));
    await page.route(base + '/7/records/services?*', (r) =>
      r.fulfill({ json: { data: [{ occurred_on: '2026-03-20' }] } }),
    );
    const pending = Promise.withResolvers<void>();
    await page.route(base + '/7/dashboard', (r) =>
      r.fulfill({
        json: {
          data: {
            current_odometer_km: 1350,
            total_cost_eur: '4.00',
            services_eur: '4.00',
            energy_eur: '0.00',
            expenses_eur: '0.00',
            charged_kwh: null,
            litres_per_100_km: null,
            reminders: [
              { id: 4, status: 'due', title: 'Registracija', due_on: '2026-01-01' },
              { id: 1, status: 'soon', title: 'Gume', due_odometer_km: 1500 },
              { id: 2, status: 'completed', title: 'Završeno' },
              { id: 3, status: 'open', title: 'Kasnije' },
            ],
          },
        },
      }),
    );
    await page.route(
      base + '/7/dashboard',
      async (r) => {
        await pending.promise;
        await r.fulfill({ status: 503, json: { error: { message: 'Pregled nije dostupan.' } } });
      },
      { times: 1 },
    );
    await page.goto('/vozila/7');
    const main = page.getByRole('main');
    try {
      await expect(main.getByText('Učitavanje pregleda…')).toBeVisible();
    } finally {
      pending.resolve();
    }
    await expect(main.getByRole('alert')).toHaveText('Pregled nije dostupan.');
    await main.getByRole('button', { name: 'Pokušaj ponovno' }).press('Enter');
    await expect(main.getByText('350 km', { exact: true })).toBeVisible();
    await expect(main.getByText('20.03.2026.')).toBeVisible();
    await expect(main.getByRole('listitem')).toHaveText([/Registracija.*Dospjelo/, /Gume.*Uskoro/]);
    await expect(main.getByRole('link', { name: 'Svi podsjetnici' })).toHaveAttribute(
      'href',
      '/vozila/podsjetnici?vozilo=7',
    );
    await page.screenshot({
      path: test.info().outputPath('profile-' + width + '.png'),
      fullPage: true,
    });
    await expect(
      main.getByText(
        /Završeno|Kasnije|Pregled troškova|Dodaj podsjetnik|Evidencije vozila|Planer putovanja/,
      ),
    ).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    if (width === 320) await page.getByRole('button', { name: 'Otvori izbornik' }).press('Enter');
    await page.getByRole('link', { name: 'Planer putovanja' }).press('Enter');
    const picker = main.getByLabel('Vozilo', { exact: true });
    await expect(picker).toHaveValue('7');
    await picker.selectOption('8');
    await expect(page).toHaveURL(/planer\?vozilo=8$/);
    await expect(main.getByRole('link', { name: 'Detalji vozila' })).toHaveAttribute(
      'href',
      '/vozila/8',
    );
    await page.goto('/vozila/podsjetnici');
    await expect(main.getByRole('combobox', { name: 'Vozilo', exact: true })).toHaveValue('7');
    if (width === 320) await page.getByRole('button', { name: 'Otvori izbornik' }).press('Enter');
    await expect(page.getByRole('link', { name: 'Planer putovanja' })).toHaveAttribute(
      'href',
      '/planer?vozilo=7',
    );
  });
}
