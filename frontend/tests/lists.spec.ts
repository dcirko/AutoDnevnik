import { expect, test } from '@playwright/test';

const vehicles = Array.from({ length: 13 }, (_, index) => ({
  id: index + 1,
  name: 'Auto ' + (index + 1),
  make: 'Renault',
  model: 'Clio',
  license_plate: 'ZG-' + (100 + index),
  energy_type: index === 12 ? 'diesel' : 'petrol',
  current_odometer_km: 1000 + index,
}));

for (const width of [320, 1280]) {
  test.describe('Popisi na ' + width + ' px', () => {
    test.use({ viewport: { width, height: 900 } });
    test.beforeEach(async ({ page }) => {
      await page.route('**/api/v1/auth/me', (route) =>
        route.fulfill({ json: { data: { id: 5, role: 'admin', name: 'Ana' } } }),
      );
      await page.route('**/api/v1/vehicles', (route) =>
        route.fulfill({ json: { data: vehicles } }),
      );
    });
    test.afterEach(async ({ page }) => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    });

    test('pretraga evidencije zadržava filtre pri listanju i vraća prvu stranicu', async ({
      page,
    }) => {
      await page.route('**/api/v1/vehicles/1/dashboard**', (route) =>
        route.fulfill({
          json: {
            data: { current_odometer_km: 1000, expenses_eur: '53.00', total_cost_eur: '70.00' },
          },
        }),
      );
      await page.route('**/api/v1/vehicles/1/records/expenses**', (route) => {
        const params = new URL(route.request().url()).searchParams;
        const current = Number(params.get('page'));
        const empty = params.get('q') === 'prazno';
        return route.fulfill({
          json: {
            data: empty
              ? []
              : [
                  {
                    id: current,
                    description: 'Garaža ' + current,
                    amount_eur: '5.00',
                    occurred_on: '2026-03-04',
                    category: 'parking',
                    odometer_km: null,
                  },
                ],
            meta: { page: current, last_page: empty ? 1 : 2, per_page: 20, total: empty ? 0 : 21 },
          },
        });
      });
      await page.goto('/vozila/troskovi?vozilo=1');
      await page.getByRole('button', { name: 'Filtri i sortiranje' }).press('Enter');
      const search = page.getByRole('searchbox');
      await search.fill('Garaža');
      await page.getByLabel('Kategorija troška').selectOption('parking');
      await page.getByLabel('Sortiraj po').selectOption('amount_asc');
      await page.getByLabel('Od datuma').fill('2026-03-01');
      await page.getByLabel('Do datuma').fill('2026-02-01');
      await search.press('Enter');
      await expect(page.getByRole('alert')).toContainText('Završni datum');
      await page.getByLabel('Do datuma').fill('2026-03-31');
      await search.press('Enter');
      await expect(page.getByText('Pronađeno zapisa: 21')).toBeVisible();
      const request = page.waitForRequest(
        (req) =>
          req.url().includes('records/expenses') &&
          new URL(req.url()).searchParams.get('page') === '2',
      );
      await page.getByRole('button', { name: 'Sljedeća' }).click();
      expect(Object.fromEntries(new URL((await request).url()).searchParams)).toEqual({
        page: '2',
        q: 'Garaža',
        category: 'parking',
        sort: 'amount_asc',
        from: '2026-03-01',
        to: '2026-03-31',
      });
      await expect(page.getByText('Garaža 2')).toBeVisible();
      await search.fill('prazno');
      await search.press('Enter');
      await expect(page.getByText('Nema zapisa koji odgovaraju filtrima.')).toBeVisible();
      await expect(page.getByText('53,00 €')).toBeVisible();
      await page.getByRole('button', { name: 'Očisti filtre' }).click();
      await expect(page.getByText('Garaža 1')).toBeVisible();
      await expect(search).toHaveValue('');
      await page.screenshot({
        path: test.info().outputPath('filtri-' + width + '.png'),
        fullPage: true,
      });
    });

    test('planovi se sortiraju po brojčanoj cijeni i pretražuju po nazivu', async ({ page }) => {
      const plans = vehicles.map(({ id }) => ({ id, name: 'Put ' + id, total_eur: id + '.00' }));
      await page.route('**/api/v1/vehicles/1/trips', (route) =>
        route.fulfill({ json: { data: plans } }),
      );
      await page.goto('/planer?vozilo=1');
      await page.getByLabel('Sortiraj po').selectOption('amount_desc');
      await expect(page.locator('.plan-row button').first()).toHaveText('Put 13');
      await page.getByRole('button', { name: 'Sljedeća' }).press('Enter');
      await expect(page.locator('.plan-row button')).toHaveText(['Put 3', 'Put 2', 'Put 1']);
      await page.getByRole('searchbox').fill('PUT 12');
      await expect(page.locator('.plan-row button')).toHaveText(['Put 12']);
    });

    test('status i napomena sužavaju podsjetnike uz nepromijenjen sažetak', async ({ page }) => {
      const reminders = vehicles.map(({ id }) => ({
        id,
        title: 'Servis ' + id,
        note: id === 12 ? 'Gume' : null,
        completed: id > 10,
        status: id > 10 ? 'completed' : 'open',
        due_odometer_km: 2000 - id,
      }));
      await page.route('**/api/v1/vehicles/1/dashboard**', (route) =>
        route.fulfill({ json: { data: { current_odometer_km: 1000, reminders } } }),
      );
      await page.goto('/vozila/podsjetnici?vozilo=1');
      await page.getByLabel('Sortiraj po').selectOption('km');
      await expect(page.locator('.reminder h3').first()).toHaveText('Servis 10');
      await page.getByRole('combobox', { name: 'Status', exact: true }).selectOption('completed');
      await page.getByRole('searchbox').fill('gume');
      await expect(page.locator('.reminder h3')).toHaveText(['Servis 12']);
      await expect(page.getByRole('definition').last()).toHaveText('3');
    });

    test('dug popis kategorija izdvaja kategorije bez članaka', async ({ page }) => {
      const categories = Array.from({ length: 16 }, (_, id) => ({
        id: id + 1,
        name: 'Tema ' + id,
        articles_count: id,
      }));
      await page.route('**/api/v1/admin/categories', (route) =>
        route.fulfill({ json: { data: categories } }),
      );
      await page.goto('/administracija/kategorije');
      await page.getByLabel('Sortiraj po').selectOption('count');
      await expect(page.locator('.cms-articles h3').first()).toHaveText('Tema 15');
      await page.getByLabel('Uporaba').selectOption('empty');
      await expect(page.locator('.cms-articles h3')).toHaveText(['Tema 0']);
      await page.getByRole('button', { name: 'Preimenuj' }).click();
      await expect(page.getByLabel('Novi naziv')).toBeFocused();
      await page.getByRole('button', { name: 'Odustani' }).click();
      await expect(page.getByLabel('Uporaba')).toHaveValue('empty');
    });

    for (const [path, endpoint, sort] of [
      ['/vijesti', 'articles', 'oldest'],
      ['/urednistvo', 'cms/articles', 'title_desc'],
      ['/administracija/korisnici', 'admin/users', 'name_desc'],
    ]) {
      test(path + ' čuva redoslijed i pojam u poveznici i API pozivu', async ({ page }) => {
        await page.route('**/api/v1/categories', (route) => route.fulfill({ json: { data: [] } }));
        await page.route('**/api/v1/' + endpoint + '**', (route) => {
          const number = Number(new URL(route.request().url()).searchParams.get('page') ?? 1);
          const item = {
            id: 1,
            title: 'Vijest',
            category: { id: 1, name: 'Test' },
            name: 'Ana',
            role: 'user',
            email: 'ana@example.test',
          };
          return route.fulfill({
            json: { data: [item], meta: { page: number, last_page: 2, total: 2 } },
          });
        });
        await page.goto(path + '?page=2');
        await page.getByRole('searchbox').fill('Ana');
        await page.getByLabel('Sortiraj po').selectOption(sort);
        await page.getByRole('button', { name: 'Pretraži', exact: true }).click();
        await expect(page.getByText('Stranica 1 od 2')).toBeVisible();
        const next = page.waitForRequest(
          (req) =>
            req.url().includes('/api/v1/' + endpoint) &&
            new URL(req.url()).searchParams.get('page') === '2',
        );
        await page.getByRole('link', { name: /Sljedeća/ }).click();
        for (const url of [(await next).url(), page.url()]) {
          expect(Object.fromEntries(new URL(url).searchParams)).toEqual({
            q: 'Ana',
            page: '2',
            sort,
          });
        }
        await expect(page.getByLabel('Sortiraj po')).toHaveValue(sort);
        await page.getByRole('link', { name: 'Očisti filtre' }).click();
        await expect(page.getByLabel('Sortiraj po')).toHaveValue('');
      });
    }

    test('vozila se pretražuju i sortiraju kroz sve stranice', async ({ page }) => {
      await page.goto('/vozila');
      await page.getByRole('button', { name: 'Sljedeća' }).click();
      await expect(page.getByText('Auto 13', { exact: true })).toBeVisible();
      await page.getByLabel('Sortiraj po').selectOption('km_desc');
      await expect(page.locator('.vehicle-grid h2').first()).toHaveText('Auto 13');
      await page.getByRole('searchbox').fill('zg-112');
      await expect(page.locator('.vehicle-grid h2')).toHaveText(['Auto 13']);
      await page.getByLabel('Pogon').selectOption('petrol');
      await expect(page.getByText('Nema vozila koja odgovaraju filtrima.')).toBeVisible();
      await page.getByRole('button', { name: 'Očisti filtre' }).click();
      await expect(page.getByText('Stranica 1 od 2')).toBeVisible();
    });
  });
}
