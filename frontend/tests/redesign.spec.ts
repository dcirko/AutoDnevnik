import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('**/api/v1/auth/me', (route) => route.fulfill({ status: 401 }));
  await page.route('**/api/v1/articles', (route) => route.fulfill({ json: { data: [] } }));
});

test('poveznica na projekt i izlaz s nepoznate adrese', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'O projektu' }).click();
  await expect(page.getByRole('heading', { name: 'O projektu' })).toBeVisible();
  await page.goto('/nepoznata-adresa');
  await page.getByRole('link', { name: 'Povratak na početnu' }).click();
  await expect(page).toHaveURL('/');
});

test('prikaz lozinke čuva upisanu vrijednost', async ({ page }) => {
  await page.goto('/prijava');
  const password = page.getByLabel('Lozinka', { exact: true });
  await password.fill('Primjer123!');
  await page.getByRole('button', { name: 'Prikaži lozinku' }).click();
  await expect(password).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Sakrij lozinku' }).click();
  await expect(password).toHaveAttribute('type', 'password');
  await expect(password).toHaveValue('Primjer123!');
});

test('odustajanje od izlaska zadržava podatke vozila', async ({ page }) => {
  await page.unroute('**/api/v1/auth/me');
  await page.route('**/api/v1/auth/me', (route) =>
    route.fulfill({ json: { data: { id: 5, role: 'user', name: 'Ana' } } }),
  );
  await page.goto('/vozila/novo');
  const name = page.getByLabel('Naziv', { exact: true });
  await name.fill('Moj auto');
  await page.getByRole('link', { name: 'Odustani' }).click();
  const dialog = page.getByRole('dialog', { name: 'Odbaciti promjene?' });
  await dialog.getByRole('button', { name: 'Odustani' }).click();
  await expect(name).toHaveValue('Moj auto');
  await page.getByRole('link', { name: 'Odustani' }).click();
  await dialog.getByRole('button', { name: 'Odbaci promjene' }).click();
  await expect(page).toHaveURL('/vozila');
});
test('zabranjeni pristup uredništvu omogućuje povratak na početnu', async ({ page }) => {
  await page.route('**/api/v1/cms/articles**', (route) =>
    route.fulfill({ status: 403, json: { error: { message: 'Pristup odbijen.' } } }),
  );
  await page.goto('/urednistvo');
  await expect(page.getByRole('alert')).toHaveText('Pristup odbijen.');
  await expect(page.getByRole('link', { name: 'Nova vijest' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Povratak na početnu' }).click();
  await expect(page).toHaveURL('/');
});
test('brisanje upita bez rezultata zadržava filtre do sljedeće pretrage', async ({ page }) => {
  await page.route('**/api/v1/categories', (route) => route.fulfill({ json: { data: [] } }));
  await page.route('**/api/v1/cms/articles**', (route) =>
    route.fulfill({ json: { data: [], meta: { page: 1, last_page: 1, total: 0 } } }),
  );
  await page.goto('/urednistvo?q=Test');
  const query = page.getByLabel('Pretraži naslov');
  await expect(page.getByText('Nema rezultata')).toBeVisible();
  await query.clear();
  await expect(query).toBeVisible();
  await page.getByRole('button', { name: 'Pretraži' }).click();
  await expect(page.getByText('Još nema vijesti')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Nova vijest' })).toHaveCount(1);
});
