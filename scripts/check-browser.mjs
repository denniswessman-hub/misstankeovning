import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const url = process.env.TEST_APP_URL ?? 'http://127.0.0.1:4173/';
const platform = process.platform === 'win32' ? { channel: 'msedge' } : {};
const browser = await chromium.launch(platform);
try {
  const context = await browser.newContext({
    viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    permissions: ['clipboard-read', 'clipboard-write'], colorScheme: 'light',
  });
  const page = await context.newPage();
  const errors = [];
  const externalRequests = [];
  page.on('pageerror', value => errors.push(value.message));
  page.on('request', request => {
    if (new URL(request.url()).origin !== new URL(url).origin) externalRequests.push(request.url());
  });
  const fill = (selector, value) => page.locator(selector).fill(value);
  const select = (name, value) => page.locator(`select[data-name="${name}"]`).selectOption(value);
  const click = (name) => page.getByRole('button', { name, exact: true }).click();
  const noOverflow = async () => assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  const field = (name) => `[data-name="${name}"]`;

  await page.goto(url);
  await page.getByRole('heading', { name: 'Bygg ett övningsfall' }).waitFor();
  await noOverflow();
  await click('Byt till mörkt tema');
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
  await page.getByText('Person och förhör för rättighetsmanus', { exact: true }).click();
  await fill(field('name'), 'Kim Exempel');
  await select('age', 'adult');
  await fill(field('interviewDate'), '2026-12-02');
  await fill(field('language'), 'svenska');
  await select('interpreter', 'not-needed');
  await select('counsel', 'present');

  await page.getByText('Sök på brottskod eller lagrum', { exact: true }).click();
  await fill('[data-group="search"]', '0853');
  await page.getByRole('button', { name: /^0853/ }).click();
  await page.getByRole('button', { name: 'Stöld', exact: true }).click();
  await click('Byt brott');
  await select('templateId', 'misshandel');
  await fill(field('startDate'), '2026-11-27');
  await fill(field('startTime'), '19:42');
  await fill(field('town'), 'Gävle');
  await fill(field('location'), 'gångvägen vid Stationsparken');
  await fill(field('action'), 'slagit Sam med öppen hand');
  await fill(field('target'), 'Sam Exempel');
  await fill(field('effect'), 'smärta i kinden');
  await fill(field('intent'), 'slog avsiktligt för att det skulle göra ont');
  await fill(field('gradeFacts'), 'En hård örfil med övergående smärta.');
  await noOverflow();

  await page.getByText('Appfiler hämtade för offlinebruk', { exact: true }).waitFor();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await Promise.all([page.waitForNavigation(), click('Uppdatera')]);
  await page.getByText('Sidan uppdaterad. Övningsfallet finns kvar.', { exact: true }).waitFor();
  assert.equal(await page.locator(field('name')).inputValue(), 'Kim Exempel');
  assert.equal(await page.locator(field('startTime')).inputValue(), '19:42');
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
  await click('Byt till ljust tema');

  const radio = (value) => page.locator(`[name="interview-mode"][value="${value}"]`);
  await radio('arrested').check();
  await fill(field('custodyTime'), '2026-12-02T18:21');
  assert.equal(await page.locator(field('startTime')).inputValue(), '19:42');
  await radio('executed-detention').check();
  assert.equal(await page.locator(field('custodyTime')).inputValue(), '');
  assert.equal(await page.locator('[name="interview-mode"]:checked').count(), 1);
  await radio('ordinary').check();
  assert.equal(await page.locator(field('custodyTime')).count(), 0);

  await click('Lägg till misstanke');
  const second = page.locator('[data-suspicion]').nth(1);
  await second.locator(field('templateId')).selectOption('olaga-hot');
  assert.equal(await second.locator(field('town')).inputValue(), '');
  await second.locator('[data-group="reuse"]').selectOption({ label: 'Misstanke 1' });
  assert.equal(await second.locator(field('town')).inputValue(), 'Gävle');
  await click('Skapa delgivning');
  await page.getByRole('heading', { name: 'Ditt övningsresultat' }).waitFor();
  assert.equal(await page.locator('.notice-card').count(), 2);
  await page.locator('.notice-card').nth(1).getByText('Utkast', { exact: true }).waitFor();
  await click('Ändra uppgifter');
  await second.getByRole('button', { name: 'Ta bort', exact: true }).click();
  await click('Skapa delgivning');
  await noOverflow();
  const spoken = await page.locator('.notice-text').textContent();
  assert.match(spoken, /19:42|19\.42/);
  assert.match(spoken, /slagit Sam/);
  await click('Kopiera delgivning');
  const suspicion = await page.evaluate(() => navigator.clipboard.readText());
  assert.match(suspicion, /Sam Exempel/);
  assert.doesNotMatch(suspicion, /Du har rätt att tiga/);
  await click('Rekvisit och kontroller');
  await page.getByText('Kod ej fastställd', { exact: true }).waitFor();
  await click('Rättighetsmanus');
  await click('Kopiera hela rättighetsmanuset');
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /Du har rätt att tiga/);

  await click('Lagrum och källor');
  await page.getByRole('link', { name: /Förundersökningskungörelse/ }).first().waitFor();
  await click('Täckning');
  await fill('[data-group="catalog"][data-name="query"]', '0853');
  await page.getByText('0853', { exact: true }).waitFor();
  await noOverflow();
  await click('Till övningen');
  await click('Nytt övningsfall');
  assert.equal(await page.locator(field('name')).inputValue(), '');

  await page.getByText('Appfiler hämtade för offlinebruk', { exact: true }).waitFor();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('heading', { name: 'Bygg ett övningsfall' }).waitFor();
  assert.equal(await page.locator(field('name')).inputValue(), '');
  await click('Täckning');
  await fill('[data-group="catalog"][data-name="query"]', '0853');
  await page.getByText('0853', { exact: true }).waitFor();
  assert.deepEqual(errors, []);
  assert.deepEqual(externalRequests, []);
  console.log('375 px, formulär, flera delgivningar, rekvisit, rättigheter, kopiering, källor, beständigt tema, uppdatering och offline passerade.');
} finally {
  await browser.close();
}
