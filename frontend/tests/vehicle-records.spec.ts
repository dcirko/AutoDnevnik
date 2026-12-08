import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

test('vlasnik vodi evidencije vozila i nakon izmjene vidi točan zbroj', async ({ page }) => {
  test.setTimeout(60_000);
  const email = `records-${randomUUID()}@example.test`;
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/registracija');
  await page.getByLabel('Ime', { exact: true }).fill('Testni vlasnik evidencije');
  await page.getByLabel('E-mail adresa').fill(email);
  await page.getByLabel('Lozinka', { exact: true }).fill('Lozinka za test 234');
  await page.getByLabel('Potvrdi lozinku').fill('Lozinka za test 234');
  await page.getByRole('button', { name: 'Izradi račun' }).click();
  await expect(page.getByText('Račun je uspješno stvoren.')).toBeVisible();
  await page.goto('/prijava');
  await page.getByLabel('E-mail adresa').fill(email);
  await page.getByLabel('Lozinka', { exact: true }).fill('Lozinka za test 234');
  await page.getByRole('button', { name: 'Prijavi se' }).click();
  await expect(page.getByRole('heading', { name: 'Moj profil' })).toBeVisible();

  await page.goto('/vozila/novo');
  await page.getByLabel('Naziv').fill('Auto s evidencijom');
  await page.getByLabel('Marka').fill('Renault');
  await page.getByLabel('Model', { exact: true }).fill('Zoe');
  await page.getByLabel('Modelna godina').fill('2020');
  await page.getByLabel('Pogon', { exact: true }).selectOption('electricity');
  await page.getByLabel('Početna kilometraža (km)').fill('1000');
  await page.getByRole('button', { name: 'Spremi vozilo' }).click();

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
    await page.getByRole('link', { name: 'Evidencije vozila' }).click();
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

  await page.getByRole('button', { name: 'Punjenja' }).click();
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
  await page.getByRole('button', { name: 'Dodaj zapis' }).click();
  await page.getByLabel('Datum').fill('2026-04-06');
  await page.getByLabel('Kategorija').selectOption('parking');
  await page.getByLabel('Iznos (EUR)').fill('5.20');
  await page.getByLabel('Opis').fill('Parking');
  await page.getByRole('button', { name: 'Spremi zapis' }).click();
  await expect(page.getByRole('heading', { name: 'Parking' })).toBeVisible();
  await expect(page.getByRole('definition').filter({ hasText: /40[,.]20/ })).toBeVisible();
  await page.getByRole('button', { name: 'Uredi zapis' }).click();
  await page.getByLabel('Iznos (EUR)').fill('6.00');
  await page.getByRole('button', { name: 'Spremi zapis' }).click();
  await expect(page.getByRole('definition').filter({ hasText: /41[,.]00/ })).toBeVisible();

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
});
