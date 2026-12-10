import { expect, test } from '@playwright/test';

test('kontrolna provjera prijenosa traga', async ({ page }) => {
  await page.goto('/registracija');
  expect(page.url()).toContain('/namjerna-pogreska');
});

test.beforeEach(async ({ page }) => {
  await page.route('**/api/v1/auth/csrf', (route) => route.fulfill({ status: 204 }));
});

test('registracija prikazuje potvrdu nakon uspješnog upisa', async ({ page }) => {
  await page.route('**/api/v1/auth/register', async (route) => {
    expect(route.request().method()).toBe('POST');
    expect(route.request().postDataJSON()).toMatchObject({
      name: 'Testni vlasnik',
      email: 'vlasnik@example.test',
    });
    await route.fulfill({ status: 201, json: { data: { id: 1 } } });
  });
  await page.goto('/registracija');
  await page.getByLabel('Ime', { exact: true }).fill('Testni vlasnik');
  await page.getByLabel('E-mail adresa').fill('vlasnik@example.test');
  await page.getByLabel('Lozinka', { exact: true }).fill('Lozinka za test 123');
  await page.getByLabel('Potvrdi lozinku').fill('Lozinka za test 123');
  await page.getByRole('button', { name: 'Izradi račun' }).click();
  await expect(page.getByRole('status')).toHaveText('Račun je uspješno stvoren.');
  await expect(page.getByRole('link', { name: 'Prijavi se', exact: true })).toHaveAttribute(
    'href',
    '/prijava',
  );
});

test('registracija prikazuje pogrešku uz polje i ponovno omogućuje slanje', async ({ page }) => {
  let completeRequest!: () => void;
  const responseReady = new Promise<void>((resolve) => {
    completeRequest = resolve;
  });
  await page.route('**/api/v1/auth/register', async (route) => {
    await responseReady;
    await route.fulfill({
      status: 422,
      json: {
        error: {
          message: 'Provjeri označena polja.',
          fields: { email: ['E-mail je već zauzet.'] },
        },
      },
    });
  });
  await page.goto('/registracija');
  await page.getByRole('button', { name: 'Izradi račun' }).click();
  try {
    await expect(page.getByRole('button', { name: 'Spremanje…' })).toBeDisabled();
  } finally {
    completeRequest();
  }
  await expect(page.getByRole('alert')).toHaveText('Provjeri označena polja.');
  await expect(page.getByLabel('E-mail adresa')).toHaveAccessibleDescription(
    'E-mail je već zauzet.',
  );
  await expect(page.getByRole('button', { name: 'Izradi račun' })).toBeEnabled();
});
