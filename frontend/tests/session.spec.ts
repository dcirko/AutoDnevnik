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
  await page.getByLabel('Modelna godina').fill('2020');
  await page.getByLabel('Pogon', { exact: true }).selectOption('petrol');
  await page.getByLabel('Početna kilometraža (km)').fill('0');
  await page.getByRole('button', { name: 'Spremi vozilo' }).click();
  await expect(page.getByRole('heading', { name: 'Testno vozilo' })).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('Vozilo je spremljeno.');
  const vehicleUrl = new URL(page.url()).pathname;

  await page.getByRole('link', { name: 'Uredi vozilo' }).click();
  await expect(page.getByLabel('Naziv')).toHaveValue('Testno vozilo');
  await page.getByLabel('Naziv').fill('Preimenovano vozilo');
  await page.getByRole('button', { name: 'Spremi vozilo' }).click();
  await expect(page.getByRole('heading', { name: 'Preimenovano vozilo' })).toBeVisible();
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
