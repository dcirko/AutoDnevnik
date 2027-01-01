import { expect, test } from '@playwright/test';

test('dodatni troškovi gradskog benzinca na 1280 px', async ({ page }) => {
  const vehicle = '**/api/v1/vehicles/7';
  const expenses = [
    {
      id: 2,
      occurred_on: '2026-04-06',
      description: 'Godišnje osiguranje vozila',
      category: 'insurance',
      amount_eur: '1240.50',
      odometer_km: 48200,
    },
    {
      id: 1,
      occurred_on: '2026-04-05',
      description: 'Parkiranje u gradskoj garaži',
      category: 'parking',
      amount_eur: '6.00',
      odometer_km: null,
    },
  ];
  await page.route('**/api/v1/auth/me', (route) =>
    route.fulfill({
      json: { data: { id: 5, name: 'Vlasnik', email: 'test@example.test', role: 'user' } },
    }),
  );
  await page.route(vehicle, (route) =>
    route.fulfill({ json: { data: { id: 7, name: 'Gradski benzinac', energy_type: 'petrol' } } }),
  );
  await page.route(vehicle + '/dashboard**', (route) =>
    route.fulfill({
      json: {
        data: {
          current_odometer_km: 48200,
          services_eur: '0.00',
          expenses_eur: '1246.50',
          total_cost_eur: '1246.50',
        },
      },
    }),
  );
  await page.route(vehicle + '/records/services?page=1', (route) =>
    route.fulfill({ json: { data: [], meta: { page: 1, last_page: 1, per_page: 20, total: 0 } } }),
  );
  await page.route(vehicle + '/records/expenses?page=1', (route) =>
    route.fulfill({
      json: {
        data: expenses,
        meta: { page: 1, last_page: 1, per_page: 20, total: expenses.length },
      },
    }),
  );

  await page.goto('/vozila/7/evidencije');
  await expect(page.getByRole('link', { name: 'Planer putovanja' })).toBeVisible();
  await expect(page.getByText('U ovoj evidenciji još nema zapisa.')).toBeVisible();
  await page.getByRole('button', { name: 'Dodatni troškovi' }).click();
  await expect(page.getByRole('definition')).toHaveText(['1.246,50 €', '48.200 km', '1.246,50 €']);
  await expect(page.locator('.record-amount')).toHaveText(['1.240,50 €', '6,00 €']);
  await expect(page).toHaveScreenshot('dodatni-troskovi.png', { fullPage: true });
});
