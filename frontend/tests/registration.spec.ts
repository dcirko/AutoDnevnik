import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('**/api/v1/auth/csrf', (route) => route.fulfill({ status: 204 }));
});

for (const width of [320, 1280]) {
  test(`vidljiv fokus u zaglavlju i obrascu registracije na ${width} px`, async ({ page }) => {
    await page.route('**/api/v1/auth/me', (route) => route.fulfill({ status: 401 }));
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/registracija');
    const name = page.getByLabel('Ime', { exact: true });
    await expect(name).toBeVisible();
    await page.keyboard.press('Tab');
    const home = page.getByRole('link', { name: 'AutoDnevnik, početna' });
    await expect(home).toBeFocused();
    await expect(home).toHaveCSS('outline', 'rgb(239, 192, 123) solid 2px');
    if (width === 320) {
      const open = page.getByRole('button', { name: 'Otvori izbornik' });
      await open.press('Enter');
      await expect(page.getByRole('button', { name: 'Zatvori izbornik' })).toBeFocused();
      await expect(page.getByRole('link', { name: 'Prijava' })).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(open).toBeFocused();
      await page.keyboard.press('Tab');
    } else {
      await page.getByRole('link', { name: 'Prijava' }).press('Tab');
    }
    await expect(name).toBeFocused();
    await expect(name).toHaveCSS('outline', 'rgb(15, 52, 96) solid 2px');
    await page.keyboard.press('Tab');
    await expect(page.getByLabel('E-mail adresa')).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}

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
  await page.getByLabel('Lozinka', { exact: true }).fill('Lozinka za test 123!');
  await page.getByLabel('Potvrdi lozinku').fill('Lozinka za test 123!');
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
    await expect(page.getByRole('link', { name: 'Prijavi se', exact: true })).toHaveCount(0);
  } finally {
    completeRequest();
  }
  await expect(page.getByRole('alert')).toHaveText('Provjeri označena polja.');
  await expect(page.getByLabel('E-mail adresa')).toHaveAccessibleDescription(
    'E-mail je već zauzet.',
  );
  await expect(page.getByRole('button', { name: 'Izradi račun' })).toBeEnabled();
  await expect(page.getByLabel('E-mail adresa')).toBeFocused();
});
