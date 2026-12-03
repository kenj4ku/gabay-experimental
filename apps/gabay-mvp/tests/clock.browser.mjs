// Run after building: node --import tsx tests/clock.browser.mjs
// Playwright can be installed locally or provided via PLAYWRIGHT_MODULE.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { INITIAL_ACCOUNTS } from '../src/data/demoSeed.ts';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const origin = 'http://127.0.0.1:4560';
const admin = INITIAL_ACCOUNTS.find((account) => account.role === 'admin');
const browser = await chromium.launch({ channel: 'chrome' });

try {
  for (const width of [1440, 390]) {
    const mobile = width === 390;
    const context = await browser.newContext({
      viewport: { width, height: mobile ? 844 : 1000 },
      hasTouch: mobile,
      isMobile: mobile,
      reducedMotion: 'reduce',
      timezoneId: 'America/Los_Angeles',
    });
    await context.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      const path = resolve('dist', '.' + (url.pathname === '/' ? '/index.html' : url.pathname));
      return existsSync(path) ? route.fulfill({ path }) : route.fulfill({ status: 404 });
    });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    await page.clock.install({ time: new Date('2027-01-01T15:59:57Z') });
    await page.clock.pauseAt(new Date('2027-01-01T15:59:59Z'));
    await page.goto(origin, { waitUntil: 'domcontentloaded' });

    const button = (name) => page.getByRole('button', { name, exact: true }).filter({ visible: true });
    const nav = async (name) => {
      if (mobile) await button('Open navigation menu').click({ force: true });
      await page.getByRole('navigation').getByRole('button', { name, exact: true }).filter({ visible: true }).click({ force: true });
    };
    await page.getByPlaceholder('e.g. student@gabay.invalid').fill(admin.email);
    const password = page.locator('input[type=password]').first();
    await password.fill(admin.password);
    await password.evaluate((input) => input.form.requestSubmit());

    const clock = page.locator('header time');
    const mode = page.locator('p').filter({ hasText: 'Used for classroom statuses and room-use decisions.' });
    const expectMode = (text) => mode.getByText(text, { exact: true }).waitFor();
    await clock.waitFor();
    assert.equal(await clock.getAttribute('datetime'), '2027-01-01T23:59:59+08:00');
    await expectMode('Simulated schedule time');
    assert.match(await mode.innerText(), /2026-12-03.*7:30:00 AM/);
    await page.clock.runFor(1000);
    await page.locator('header time[datetime="2027-01-02T00:00:00+08:00"]').waitFor();
    assert.match(await mode.innerText(), /7:30:00 AM/);

    await nav('Admin Management');
    await button('08:15 AM').click({ force: true });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expectMode('Simulated schedule time');
    assert.match(await mode.innerText(), /2026-12-03.*8:15:00 AM/);
    assert.equal(await clock.getAttribute('datetime'), '2027-01-02T00:00:00+08:00');

    await nav('Admin Management');
    await button('Use Live Manila Time').click({ force: true });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expectMode('Live schedule time');
    await nav('Room Schedules');
    await page.getByText('No scheduled classes match your selected filters.').waitFor();

    await nav('Admin Management');
    await button('Reset Demo Data').click({ force: true });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expectMode('Simulated schedule time');
    assert.match(await mode.innerText(), /2026-12-03.*7:30:00 AM/);
    await page.clock.runFor(1000);
    await page.locator('header time[datetime="2027-01-02T00:00:01+08:00"]').waitFor();
    await nav('Walking Directions');
    for (const [start, end, endpoint] of [
      ['guard-house', 'audio-visual-room', '712,864'],
      ['computer-studies-department', 'audio-visual-room', '712,864'],
      ['nursing-department', 'salceda-building', '904,484'],
    ]) {
      await page.locator('select').nth(0).selectOption(start);
      await page.locator('select').nth(1).selectOption(end);
      await page.locator('svg polyline[points$=" ' + endpoint + '"]').first().waitFor();
    }

    await nav('Classroom Directory');
    await button('FIRST FLOOR').click({ force: true });
    await page.locator('svg[viewBox="460 650 730 585"]').waitFor();
    await button('SECOND FLOOR').click({ force: true });
    const floor = page.locator('svg[viewBox="460 18 730 585"]');
    for (const label of ['CL 1', 'CL 3']) {
      await floor.getByRole('button', { name: new RegExp('^' + label + ' ') }).press('Enter');
      await page.getByRole('heading', { name: label, exact: true }).waitFor();
    }
    console.log(width + 'px: AVR and Salceda route endpoints, both floor crops, and CL 1 / CL 3 selection');
    await context.close();
    console.log(width + 'px: live ticking and midnight rollover, simulated override, refresh, live mode, demo reset');
  }
} finally {
  await browser.close();
}
