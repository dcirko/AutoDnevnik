import { randomUUID } from 'node:crypto';
import { expect, Page, test } from '@playwright/test';

test('urednik objavljuje i povlači vijest koju posjetitelj pronalazi pretragom', async ({
  page,
  browser,
}) => {
  test.setTimeout(60_000);
  const title = 'Održavanje vozila ' + randomUUID();
  const updatedTitle = '<em>Prije puta</em> ' + title;

  await page.setViewportSize({ width: 1280, height: 900 });
  await signInAsEditor(page);
  const loadList = Promise.withResolvers<void>();
  await page.route(
    (url) => url.pathname === '/api/v1/cms/articles',
    async (route) => {
      await loadList.promise;
      await route.continue();
    },
    { times: 1 },
  );
  await page.getByRole('link', { name: 'Uredništvo', exact: true }).click();
  try {
    await expect(page.locator('.cms-page').getByRole('status')).toHaveText('Učitavanje vijesti…');
  } finally {
    loadList.resolve();
  }
  await expect(page.getByRole('heading', { name: 'Uredništvo vijesti' })).toBeVisible();
  await page.getByRole('link', { name: 'Nova vijest' }).click();
  const editor = page.getByRole('textbox', { name: 'Sadržaj vijesti' });
  await expect(editor).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1280);

  await page.setViewportSize({ width: 320, height: 900 });
  await page.getByRole('button', { name: 'Spremi nacrt' }).click();
  await expect(page.getByLabel('Naslov', { exact: true })).toHaveAttribute('aria-invalid', 'true');
  await page.getByLabel('Naslov', { exact: true }).fill(title);
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Sažetak')).toBeFocused();
  await page.getByLabel('Sažetak').fill('Priprema automobila za put.');
  await page.getByLabel('Kategorija').selectOption({ label: 'CMS preglednički test' });
  await editor.click();
  await editor.press('Control+b');
  await editor.pressSequentially('Provjeri razinu ulja.');
  await expect(editor.locator('strong')).toHaveText('Provjeri razinu ulja.');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.getByRole('button', { name: 'Spremi nacrt' }).click();
  await expect(page).toHaveURL(/\/urednistvo\/\d+\/uredi$/);
  const id = Number(new URL(page.url()).pathname.split('/')[2]);
  const publicApi = '/api/v1/articles/' + id;
  await expect(page.getByText('Nacrt', { exact: true })).toBeVisible();
  await expect(page.getByText(/Nacrt nije javno vidljiv/)).toBeVisible();
  expect((await page.request.get(publicApi)).status()).toBe(404);

  await page.getByLabel('Naslov', { exact: true }).fill(updatedTitle);
  await expect(page.getByRole('button', { name: 'Objavi vijest' })).toBeDisabled();
  await page.getByRole('button', { name: 'Spremi izmjene' }).click();
  await expect(page.getByRole('status')).toHaveText('Vijest je spremljena.');
  await page.getByRole('button', { name: 'Objavi vijest' }).click();
  await expect(page.getByRole('status')).toHaveText('Vijest je objavljena.');
  await page.getByRole('link', { name: 'Pogledaj objavu' }).click();
  await expect(page.getByRole('heading', { name: updatedTitle })).toBeVisible();
  await expect(page.locator('strong').getByText('Provjeri razinu ulja.')).toBeVisible();

  const visitor = await browser.newPage();
  try {
    await visitor.goto('/');
    await expect(visitor.getByRole('link', { name: updatedTitle })).toBeVisible();
    await visitor.goto('/o-projektu');
    await visitor.getByRole('link', { name: 'Pogledaj vijesti i savjete' }).click();
    const query = visitor.getByLabel('Pretraži vijesti');
    const search = visitor.getByRole('button', { name: 'Pretraži' });
    await query.fill(randomUUID());
    await search.click();
    await expect(visitor.getByText('Nema vijesti koje odgovaraju pretrazi.')).toBeVisible();
    await query.fill(updatedTitle);
    await visitor.getByLabel('Kategorija').selectOption({ label: 'CMS preglednički test' });
    await search.click();
    await visitor.getByRole('link', { name: updatedTitle }).click();
    const heading = visitor.getByRole('heading', { name: updatedTitle, exact: true });
    await expect(heading).toBeVisible();
    await expect(heading.locator('em')).toHaveCount(0);

    await page.goBack();
    await page.getByRole('button', { name: 'Povuci objavu' }).click();
    await expect(page.getByRole('status')).toHaveText('Vijest je povučena.');
    await visitor.reload();
    await expect(visitor.getByRole('heading', { name: 'Vijest nije pronađena' })).toBeVisible();
  } finally {
    await visitor.close();
  }
  expect((await page.request.get(publicApi)).status()).toBe(404);
  await page.getByRole('link', { name: 'Uredništvo vijesti' }).click();
  await page.getByLabel('Pretraži naslov').fill(updatedTitle);
  await page.getByRole('button', { name: 'Pretraži' }).click();
  await expect(page.getByRole('link', { name: updatedTitle })).toHaveCount(1);
});

test('urednik upravlja slikom i potvrđuje brisanje vlastite vijesti', async ({ page }) => {
  const title = 'Vijest sa slikom ' + randomUUID();
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j9eQAAAAASUVORK5CYII=',
    'base64',
  );

  await page.setViewportSize({ width: 1280, height: 900 });
  await signInAsEditor(page);
  await page.getByRole('link', { name: 'Uredništvo', exact: true }).click();
  await page.getByRole('link', { name: 'Nova vijest' }).click();
  const editor = page.getByRole('textbox', { name: 'Sadržaj vijesti' });
  await expect(editor).toBeVisible();
  const headline = page.getByLabel('Naslov', { exact: true });
  await headline.fill(title);
  await expect(headline).toHaveValue(title);
  await page.getByLabel('Sažetak').fill('Sažetak vijesti o slici.');
  await page.getByLabel('Kategorija').selectOption({ label: 'CMS preglednički test' });
  await editor.pressSequentially('Sadržaj vijesti o slici.');
  await page.getByRole('button', { name: 'Spremi nacrt' }).click();
  await expect(page).toHaveURL(/\/urednistvo\/\d+\/uredi$/);
  const id = Number(new URL(page.url()).pathname.split('/')[2]);
  const publicApi = '/api/v1/articles/' + id;

  const file = page.getByLabel('Datoteka slike');
  const alt = page.getByLabel('Alternativni tekst');
  await expect(file).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1280);
  await page.setViewportSize({ width: 320, height: 900 });
  await file.setInputFiles({
    name: 'bilješka.png',
    mimeType: 'image/png',
    buffer: Buffer.from('Običan tekst.'),
  });
  await alt.fill('Opis naslovnice');
  await page.getByRole('button', { name: 'Prenesi sliku' }).click();
  await expect(file).toHaveAttribute('aria-invalid', 'true');

  await file.setInputFiles({ name: 'naslovnica.png', mimeType: 'image/png', buffer: png });
  await page.getByRole('button', { name: 'Prenesi sliku' }).click();
  const firstPreview = page.getByRole('img', { name: 'Opis naslovnice' });
  await expect(firstPreview).toHaveJSProperty('naturalWidth', 1);
  const firstUrl = await firstPreview.getAttribute('src');
  expect((await page.request.get(publicApi + '/image')).status()).toBe(404);

  await page.getByLabel('Naslov', { exact: true }).fill('Izmjena: ' + title);
  await file.setInputFiles({ name: 'zamjena.png', mimeType: 'image/png', buffer: png });
  await alt.fill('Opis zamjenske slike');
  await page.getByRole('button', { name: 'Zamijeni sliku' }).click();
  const secondPreview = page.getByRole('img', { name: 'Opis zamjenske slike' });
  await expect(secondPreview).toHaveJSProperty('naturalWidth', 1);
  expect(await secondPreview.getAttribute('src')).not.toBe(firstUrl);
  await expect(page.getByLabel('Naslov', { exact: true })).toHaveValue('Izmjena: ' + title);
  await page.getByRole('button', { name: 'Spremi izmjene' }).click();
  await page.getByRole('button', { name: 'Objavi vijest' }).click();
  await expect(page.getByRole('status')).toHaveText('Vijest je objavljena.');
  expect((await page.request.get(publicApi + '/image')).status()).toBe(200);

  await page.getByRole('button', { name: 'Ukloni sliku' }).click();
  await expect(secondPreview).toHaveCount(0);
  expect((await page.request.get(publicApi + '/image')).status()).toBe(404);
  await file.setInputFiles({ name: 'naslovnica.png', mimeType: 'image/png', buffer: png });
  await alt.fill('Završna naslovnica');
  await page.getByRole('button', { name: 'Prenesi sliku' }).click();
  await expect(page.getByRole('img', { name: 'Završna naslovnica' })).toBeVisible();

  const deleteButton = page.getByRole('button', { name: 'Obriši vijest' });
  await deleteButton.click();
  const dialog = page.getByRole('dialog', { name: 'Obrisati vijest?' });
  await expect(dialog.getByRole('button', { name: 'Odustani' })).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  expect((await page.request.get(publicApi)).status()).toBe(200);
  await deleteButton.click();
  await dialog.getByRole('button', { name: 'Potvrdi brisanje' }).click();
  await expect(page.locator('app-notification').getByRole('status')).toHaveText(
    'Vijest je obrisana.',
  );
  await expect(page.getByText('Učitavanje vijesti…')).toBeHidden();
  await expect(page.getByRole('link', { name: title })).toHaveCount(0);
  expect((await page.request.get(publicApi)).status()).toBe(404);
  expect((await page.request.get(publicApi + '/image')).status()).toBe(404);
});

test('administrator upravlja kategorijama i potvrđuje brisanje', async ({ page }) => {
  const name = 'Kategorija ' + randomUUID();
  await page.setViewportSize({ width: 1280, height: 900 });
  await signIn(page, 'cms-browser-admin@example.test', 'Sintetička lozinka administratora 42');
  await page.getByRole('button', { name: 'Admin', exact: true }).click();
  await page.getByRole('link', { name: 'Kategorije' }).click();
  await expect(page.getByRole('heading', { name: 'Kategorije', exact: true })).toBeVisible();
  const field = page.getByRole('textbox', { name: 'Naziv kategorije' });
  await page.getByRole('button', { name: 'Dodaj kategoriju' }).click();
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await field.fill(name);
  await field.press('Enter');
  await expect(page.getByRole('status')).toHaveText('Kategorija je dodana.');
  const row = page.getByRole('listitem').filter({ hasText: name });
  await row.getByRole('button', { name: 'Preimenuj' }).click();
  const rename = page.getByRole('textbox', { name: 'Novi naziv' });
  await expect(rename).toBeFocused();
  await rename.fill(name + ' nova');
  await page.getByRole('button', { name: 'Spremi naziv' }).click();
  await expect(row).toContainText(name + ' nova');

  await page.setViewportSize({ width: 320, height: 900 });
  await row.getByRole('button', { name: 'Obriši' }).click();
  const dialog = page.getByRole('dialog', { name: 'Obrisati kategoriju?' });
  await expect(dialog.getByRole('button', { name: 'Odustani' })).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.keyboard.press('Escape');
  await expect(row).toBeVisible();
  await row.getByRole('button', { name: 'Obriši' }).click();
  await dialog.getByRole('button', { name: 'Potvrdi brisanje' }).click();
  await expect(row).toHaveCount(0);
  await expect(page.getByRole('status')).toHaveText('Kategorija je obrisana.');
  const used = page.getByRole('listitem').filter({ hasText: 'Kategorija s testnim nacrtom' });
  await used.getByRole('button', { name: 'Obriši' }).click();
  await dialog.getByRole('button', { name: 'Potvrdi brisanje' }).click();
  await expect(page.getByRole('alert')).toHaveText(
    'Kategorija se koristi u vijestima. Najprije im dodijeli drugu kategoriju.',
  );
  await expect(used).toBeVisible();
});

test('administrator mijenja ovlasti i poništava otvorene sesije', async ({ page, browser }) => {
  const email = 'cms-browser-target@example.test';
  const password = 'Sintetička lozinka korisnika 42';
  const targetContext = await browser.newContext();
  const secondSession = await browser.newContext();
  try {
    const target = await targetContext.newPage();
    await signIn(target, email, password);
    await signIn(await secondSession.newPage(), email, password);
    await expect(target.getByRole('link', { name: 'Korisnici' })).toHaveCount(0);
    expect((await target.request.get('/api/v1/admin/users')).status()).toBe(403);

    await signIn(page, 'cms-browser-admin@example.test', 'Sintetička lozinka administratora 42');
    await page.setViewportSize({ width: 320, height: 900 });
    await page.getByRole('button', { name: 'Otvori izbornik' }).click();
    await page.getByRole('button', { name: 'Admin', exact: true }).click();
    await page.getByRole('link', { name: 'Korisnici' }).click();
    await expect(page.getByRole('dialog')).toBeHidden();
    const self = page.getByRole('listitem').filter({ hasText: 'cms-browser-admin@example.test' });
    await expect(self.getByText('Tvoj račun')).toBeVisible();
    await expect(self.getByRole('button', { name: 'Uredi pristup' })).toHaveCount(0);
    await page.getByLabel('Ime ili e-mail').fill(email);
    await page.getByRole('button', { name: 'Pretraži' }).click();
    const row = page.getByRole('listitem').filter({ hasText: email });
    await row.getByRole('button', { name: 'Uredi pristup' }).click();
    await expect(page.getByLabel('Uloga', { exact: true })).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await page.getByLabel('Uloga', { exact: true }).selectOption('editor');
    await page.getByRole('button', { name: 'Spremi pristup' }).click();
    await expect(page.getByRole('status')).toHaveText('Pristup je ažuriran.');
    expect((await target.request.get('/api/v1/cms/articles')).status()).toBe(200);
    expect((await target.request.get('/api/v1/admin/users')).status()).toBe(403);

    await page.setViewportSize({ width: 1280, height: 900 });
    await row.getByRole('button', { name: 'Uredi pristup' }).click();
    await page.getByLabel('Aktivan račun').uncheck();
    await page.getByRole('button', { name: 'Spremi pristup' }).click();
    await expect(row.getByText('Urednik', { exact: true })).toBeVisible();
    await expect(row.getByText('Neaktivan', { exact: true })).toBeVisible();
    expect((await target.request.get('/api/v1/vehicles')).status()).toBe(403);

    await row.getByRole('button', { name: 'Uredi pristup' }).click();
    await page.getByLabel('Aktivan račun').check();
    await page.getByRole('button', { name: 'Spremi pristup' }).click();
    await expect(row.getByText('Urednik', { exact: true })).toBeVisible();
    await expect(row.getByText('Aktivan', { exact: true })).toBeVisible();
    expect((await secondSession.request.get('/api/v1/auth/me')).status()).toBe(401);
    await signIn(target, email, password);
    await expect(target.getByRole('link', { name: 'Uredništvo', exact: true })).toBeVisible();
  } finally {
    await targetContext.close();
    await secondSession.close();
  }
});

test('administrator objavljuje novu vijest ili nastavlja iz spremljenog nacrta', async ({
  page,
  browser,
}) => {
  test.setTimeout(60000);
  await signIn(page, 'cms-browser-admin@example.test', 'Sintetička lozinka administratora 42');
  const visitor = await browser.newPage();
  try {
    for (const width of [320, 1280]) {
      const title = 'Savjet za vozače ' + randomUUID();
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/urednistvo/novo');
      await expect(page.getByText(/Nacrt je vidljiv samo u uredništvu/)).toBeVisible();
      await page.getByLabel('Naslov', { exact: true }).fill(title);
      await page.getByLabel('Sažetak').fill('Priprema za zimu.');
      await page.getByLabel('Kategorija').selectOption({ label: 'CMS preglednički test' });
      await page
        .getByRole('textbox', { name: 'Sadržaj vijesti' })
        .pressSequentially('Provjeri gume.');
      const publish = page.getByRole('button', { name: 'Spremi i objavi' });
      if (width === 320) {
        await page.route(
          '**/cms/articles/*/publication',
          (r) => r.fulfill({ status: 503, json: { error: { message: 'Objava nije dostupna.' } } }),
          { times: 1 },
        );
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await publish.press('Enter');
      await expect(page).toHaveURL(/\/urednistvo\/\d+\/uredi$/);
      const id = new URL(page.url()).pathname.split('/')[2];
      if (width === 320) {
        await expect(page.getByRole('alert')).toContainText('Nacrt je spremljen');
        await expect(page.getByRole('alert')).toContainText('Objava nije dostupna.');
        expect((await visitor.request.get('/api/v1/articles/' + id)).status()).toBe(404);
        await page.getByRole('button', { name: 'Objavi vijest' }).click();
      }
      await expect(page.getByRole('status')).toHaveText('Vijest je objavljena.');
      await expect(page.getByRole('link', { name: 'Pogledaj objavu' })).toHaveAttribute(
        'href',
        '/vijesti/' + id,
      );
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await expect(page.getByRole('alert')).toHaveCount(0);
      const editUrl = page.url();
      for (const reader of [page, visitor]) {
        await reader.setViewportSize({ width, height: 900 });
        for (const path of ['/', '/vijesti']) {
          await reader.goto(path);
          const link = reader.getByRole('link', { name: title });
          await expect(link).toBeVisible();
          await expect(link).toHaveAttribute('href', '/vijesti/' + id);
        }
      }
      await page.goto(editUrl);
      await page.getByRole('button', { name: 'Povuci objavu' }).click();
      await expect(page.getByText(/Nacrt nije javno vidljiv/)).toBeVisible();
      await page.getByRole('link', { name: 'Uredništvo vijesti' }).click();
      const row = page.getByRole('listitem').filter({ hasText: title });
      await expect(row).toContainText('Nacrt · nije javno vidljiv');
      await visitor.reload();
      await expect(visitor.getByRole('heading', { name: 'Objavljene vijesti' })).toBeVisible();
      await expect(visitor.getByRole('link', { name: title })).toHaveCount(0);
    }
  } finally {
    await visitor.close();
  }
});

async function signInAsEditor(page: Page): Promise<void> {
  await signIn(page, 'cms-browser-editor@example.test', 'Sintetička lozinka urednika 42');
}

async function signIn(page: Page, email: string, password: string): Promise<void> {
  await page.goto('/prijava');
  await page.getByLabel('E-mail adresa').fill(email);
  await page.getByLabel('Lozinka', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Prijavi se' }).click();
  await expect(page.getByRole('heading', { name: 'Pregled vozila' })).toBeVisible();
}

test('pretpregled i spremanje nove vijesti sa slikom te povratak filtrima', async ({ page }) => {
  await signInAsEditor(page);
  await page.goto('/urednistvo/novo');
  const title = 'Slika ' + randomUUID();
  await page.getByLabel('Naslov', { exact: true }).fill(title);
  await page.getByLabel('Sažetak', { exact: true }).fill('Pregled pripreme');
  await page
    .getByLabel('Kategorija', { exact: true })
    .selectOption({ label: 'CMS preglednički test' });
  await page.getByRole('textbox', { name: 'Sadržaj vijesti' }).fill('Novi tekst');
  await page.getByLabel('Datoteka slike').setInputFiles({
    name: 'slika.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j9eQAAAAASUVORK5CYII=',
      'base64',
    ),
  });
  await page.getByLabel('Alternativni tekst').fill('Testna slika');
  await page.getByRole('button', { name: 'Pretpregled' }).click();
  await expect(page.getByRole('dialog').getByRole('heading', { name: title })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Spremi nacrt' }).click();
  await expect(page).toHaveURL(/\/urednistvo\/\d+\/uredi$/);
  await expect(page.getByRole('img', { name: 'Testna slika' })).toHaveJSProperty('naturalWidth', 1);
  await page.getByRole('link', { name: 'Uredništvo vijesti' }).click();
  await page.getByLabel('Status').selectOption('draft');
  await page.getByLabel('Sortiraj po').selectOption('title_asc');
  await page.getByLabel('Pretraži naslov').fill(title);
  await page.getByRole('button', { name: 'Pretraži' }).click();
  await expect(page).toHaveURL(/status=draft/);
  await page.getByRole('link', { name: title }).click();
  await page.getByRole('link', { name: 'Uredništvo vijesti' }).click();
  await expect(page.getByLabel('Pretraži naslov')).toHaveValue(title);
  await expect(page.getByLabel('Status')).toHaveValue('draft');
  await expect(page.getByLabel('Sortiraj po')).toHaveValue('title_asc');
});
test('neispravna slika ne objavljuje nacrt i ponovni prijenos koristi istu vijest', async ({
  page,
}) => {
  await signInAsEditor(page);
  await page.goto('/urednistvo/novo');
  await page.getByLabel('Naslov', { exact: true }).fill('Pokušaj ' + randomUUID());
  await page.getByLabel('Sažetak').fill('Sažetak');
  await page
    .getByLabel('Kategorija', { exact: true })
    .selectOption({ label: 'CMS preglednički test' });
  await page.getByRole('textbox', { name: 'Sadržaj vijesti' }).fill('Novi tekst');
  await page.getByRole('link', { name: 'Uredništvo vijesti' }).click();
  await page.getByRole('button', { name: 'Odustani' }).click();
  const input = page.getByLabel('Datoteka slike');
  await input.setInputFiles({
    name: 'slika.png',
    mimeType: 'image/png',
    buffer: Buffer.from('Neispravna slika'),
  });
  await page.getByLabel('Alternativni tekst').fill('Naslovnica');
  await page.getByRole('button', { name: 'Spremi i objavi' }).click();
  await expect(page.getByText(/Nacrt je spremljen bez slike/)).toBeVisible();
  const editUrl = page.url();
  await expect(page.getByRole('button', { name: 'Objavi vijest' })).toBeDisabled();
  await expect(page.getByLabel('Alternativni tekst')).toHaveValue('Naslovnica');
  await input.setInputFiles({
    name: 'slika.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j9eQAAAAASUVORK5CYII=',
      'base64',
    ),
  });
  await page.getByRole('button', { name: 'Prenesi sliku' }).click();
  await expect(page.getByRole('status')).toHaveText('Slika je spremljena.');
  await expect(page.getByText(/Nacrt je spremljen bez slike/)).toHaveCount(0);
  await expect(page).toHaveURL(editUrl);
  await expect(page.getByRole('button', { name: 'Objavi vijest' })).toBeEnabled();
});
