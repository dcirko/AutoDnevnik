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
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Glavna navigacija' });
    await expect(nav.getByText('Ana Horvat')).toBeVisible();
    await expect(nav.getByText(roles[role], { exact: true })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Moja vozila' })).toBeVisible();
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
  await nav.getByRole('link', { name: 'Moja vozila' }).click();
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
