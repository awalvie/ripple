// Tests the real binary in Chromium with real touches. Run: `just test-browser`.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import puppeteer from 'puppeteer-core';
import { clock, SAMPLE, STATES, TODAY } from './states.mjs';

const port = await new Promise((done) => {
  const s = createServer().listen(0, '127.0.0.1', () => {
    const { port } = s.address();
    s.close(() => done(port));
  });
});
const base = `http://127.0.0.1:${port}`;
const server = spawn('../bin/ripple', ['-addr', `127.0.0.1:${port}`], { stdio: 'ignore' });
const temp = mkdtempSync(join(tmpdir(), 'ripple-test-'));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function until(what, check) {
  for (let i = 0; i < 60; i++) {
    const v = await check();
    if (v) return v;
    await wait(50);
  }
  assert.fail(`timed out: ${what}`);
}

const tests = {
  async 'setup asks for lengths, a start day and reminders'(t) {
    await t.open(null, '#/settings');
    await t.press('Agree and start');
    await t.click('[aria-label="Cycle length: more"]');
    await t.press('Continue');
    await t.click('[aria-label^="Monday 7 December"]');
    await t.press('Done');
    await t.sees('Remind me when it is due?');
    await t.press('Add to calendar');
    const file = await t.download('.ics');
    // 7 Dec + 29 days = 5 Jan
    assert.match(file, /DTSTART:20270104T090000/);
    assert.match(file, /DTSTART:20270108T090000/);
    assert.doesNotMatch(file, /period/i);
    const d = await t.data();
    assert.deepEqual(d.periods, [{ start: '2026-12-07', end: '2026-12-11', auto: true }]);
    assert.equal(d.settings.remindLate, true);
  },

  async 'a touch drag logs a period, and Undo takes it back'(t) {
    await t.open(STATES.empty);
    await t.drag('Tuesday 8 December', 'Friday 11 December');
    await t.sees('First day Tue 8 Dec Last day Fri 11 Dec');
    await t.press('Save 4 days');
    await t.sees('Remind me when it is due?');
    await t.press('Not now');
    assert.equal((await t.data()).periods.length, 1);
    await t.press('Undo');
    assert.equal((await t.data()).periods.length, 0);
  },

  async 'a drag stops at today and at 14 days'(t) {
    await t.open(STATES.empty);
    await t.drag('Wednesday 9 December', 'Sunday 13 December', async () => t.sees('Up to today only'));
    await t.sees('First day Wed 9 Dec Last day Fri 11 Dec');
    await t.press('Cancel');
    await t.drag('Friday 11 December', 'Monday 30 November');
    await t.sees('Save 12 days');
    await t.click('[aria-label="First day: one day earlier"]');
    await t.click('[aria-label="First day: one day earlier"]');
    await t.sees('First day Sat 28 Nov');
    assert.equal(await t.page.$eval('[aria-label="First day: one day earlier"]', (b) => b.disabled), true);
  },

  async 'the calendar stays still under a drag'(t) {
    await t.open(STATES.home);
    const top = () => t.page.$eval('[aria-label^="Tuesday 8 December"]', (e) => e.getBoundingClientRect().top);
    const before = await top();
    await t.drag('Tuesday 8 December', 'Friday 11 December', async () => assert.equal(await top(), before));
  },

  async 'a small phone can scroll from the calendar'(t) {
    await t.page.setViewport({ width: 375, height: 600, isMobile: true, hasTouch: true });
    await t.open(STATES.home);
    await until('pan', () => t.page.$('.grid.pan'));
    const cell = await t.page.$('[aria-label^="Wednesday 2 December"]');
    const { x, y } = await cell.clickablePoint();
    const touch = await t.page.touchscreen.touchStart(x, y);
    for (let i = 1; i <= 10; i++) {
      await touch.move(x, y - i * 12);
      await wait(16);
    }
    await touch.end();
    await until('scroll', () => t.page.$eval('main', (m) => m.scrollTop > 20));
    assert.equal(await t.page.$('.ends'), null);
  },

  async 'edit makes a period shorter, across two months'(t) {
    await t.open(STATES.home);
    await t.click('[aria-label^="Wednesday 2 December"]');
    await t.press('Edit dates');
    await t.sees('First day Mon 30 Nov Last day Fri 4 Dec');
    await t.click('[aria-label="Last day: one day earlier"]');
    await t.press('Save 4 days');
    assert.deepEqual((await t.data()).periods.at(-1), { start: '2026-11-30', end: '2026-12-03', auto: false });
  },

  async 'a period close to another one asks'(t) {
    await t.open(STATES.home);
    await t.click('[aria-label^="Tuesday 8 December"]');
    await t.press('Period started this day');
    await t.sees('Is this the same period?');
    await t.page.keyboard.press('Escape');
    await until('closed', async () => !(await t.page.$('dialog')));
    assert.equal((await t.data()).periods.length, 4);
    await t.drag('Tuesday 8 December', 'Wednesday 9 December');
    await t.press('Save 2 days');
    await t.sees('Is this the same period?');
    await t.sees('Together: 30 Nov – 9 Dec.');
    await t.press('One period');
    assert.deepEqual((await t.data()).periods.at(-1), { start: '2026-11-30', end: '2026-12-09', auto: false });
  },

  async 'start, end and still going'(t) {
    await t.open(STATES.late);
    await t.press('Started earlier');
    await t.click('[aria-label^="Thursday 10 December"]');
    await t.press('Period ended today');
    assert.deepEqual((await t.data()).periods.at(-1), { start: '2026-12-10', end: TODAY, auto: false });
    await t.open(STATES.ended);
    await t.press('Period still going');
    assert.deepEqual((await t.data()).periods.at(-1), { start: '2026-12-06', end: TODAY, auto: true });
    await wait(450);
    await t.press('Period ended today');
    await t.sees('It lasted 6 days');
    await wait(450);
    await t.press('Period still going');
    await t.sees('On your period');
  },

  async 'a drag from the last day makes the period longer'(t) {
    await t.open(STATES.home);
    await t.drag('Friday 4 December', 'Sunday 6 December');
    await t.press('Save 7 days');
    assert.deepEqual((await t.data()).periods.at(-1), { start: '2026-11-30', end: '2026-12-06', auto: false });
  },

  async 'an edit shows the days it drops, and keeps a guessed end'(t) {
    const kind = (day) => t.page.$eval(`[aria-label^="${day}"]`, (e) => e.dataset.kind ?? '');
    await t.open(STATES.home);
    await t.click('[aria-label^="Wednesday 2 December"]');
    await t.press('Edit dates');
    await t.click('[aria-label="Last day: one day earlier"]');
    assert.equal(await kind('Thursday 3 December'), 'period');
    assert.equal(await kind('Friday 4 December'), '');
    await t.page.keyboard.press('Escape');
    await until('saved days are back', async () => (await kind('Friday 4 December')) === 'period');
    await t.open(STATES.progress);
    await t.click('[aria-label^="Thursday 10 December"]');
    await t.press('Edit dates');
    await t.sees('Last day Still going');
    await t.click('[aria-label="First day: one day earlier"]');
    await t.press('Save 4 days');
    assert.deepEqual((await t.data()).periods.at(-1), { start: '2026-12-08', end: '2026-12-12', auto: true });
  },

  async 'joining a running period keeps it running'(t) {
    await t.open(STATES.progress);
    await t.click('[aria-label^="Friday 4 December"]');
    await t.press('Period started this day');
    await t.sees('Is this the same period?');
    await t.press('One period');
    await until('joined', async () => (await t.data()).periods.at(-1).start === '2026-12-04');
    assert.deepEqual((await t.data()).periods.at(-1), { start: '2026-12-04', end: TODAY, auto: true });
    await t.sees('On your period');
  },

  async 'a drag of the first day keeps a period running'(t) {
    await t.open(STATES.progress);
    await t.drag('Wednesday 9 December', 'Tuesday 8 December');
    await t.sees('Last day Still going');
    await t.press('Save 4 days');
    assert.equal((await t.data()).periods.at(-1).auto, true);
  },

  async 'a start next to a period adds one day, and a tap moves an end'(t) {
    await t.open(STATES.home);
    await t.click('[aria-label^="Saturday 5 December"]');
    await t.press('Period started this day');
    await t.sees('One period: 30 Nov – 5 Dec');
    assert.deepEqual((await t.data()).periods.at(-1), { start: '2026-11-30', end: '2026-12-05', auto: false });
    await t.click('[aria-label^="Wednesday 2 December"]');
    await t.press('Edit dates');
    await t.click('[aria-label^="Sunday 6 December"]');
    await t.press('Save 7 days');
    assert.equal((await t.data()).periods.at(-1).end, '2026-12-06');
  },

  async 'a failed save changes nothing on the screen'(t) {
    await t.open(STATES.home, '#/settings');
    await t.page.evaluate(() => (Storage.prototype.setItem = () => { throw new Error('full'); }));
    await t.click('[role="switch"]');
    await t.sees('Not saved');
    await t.press('OK');
    assert.equal(await t.page.$eval('[role="switch"]', (e) => e.ariaChecked), 'false');
  },

  async 'the theme choice wins over the device, also before the app starts'(t) {
    const ground = () => t.page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    await t.page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]);
    await t.open(STATES.home, '#/settings');
    const dark = await ground();
    await t.click('input[value="light"]');
    await until('light', async () => (await ground()) !== dark);
    assert.equal((await t.data()).settings.theme, 'light');
    const light = await ground();
    // Without the app's own script, only theme.js can set the theme.
    await t.page.setRequestInterception(true);
    t.page.on('request', (r) => (/assets.*\.js$/.test(r.url()) ? r.respond({ status: 200, contentType: 'text/javascript', body: '' }) : r.continue()));
    await t.page.reload();
    assert.equal(await ground(), light);
  },

  async 'a swipe down closes a sheet, and a short one does not'(t) {
    await t.open(STATES.home);
    await t.press('See this cycle');
    const pull = async (by) => {
      await wait(350);
      const { x, y } = await (await t.page.waitForSelector('dialog .head h2')).clickablePoint();
      const touch = await t.page.touchscreen.touchStart(x, y);
      for (let i = 1; i <= 6; i++) {
        await touch.move(x, y + (by * i) / 6);
        await wait(30);
      }
      await touch.end();
      await wait(300);
    };
    await pull(20);
    assert.equal(await t.page.$eval('dialog', (e) => e.style.transform), '');
    await pull(160);
    assert.equal(await t.page.$('dialog'), null);
  },

  async 'Back goes back, so the browser history does not grow'(t) {
    await t.open(STATES.home);
    await t.click('[aria-label="Settings"]');
    await t.sees('Learn from my history');
    const length = await t.page.evaluate(() => history.length);
    await t.click('a[href="#/settings/history"]');
    await t.sees('Your average cycle');
    await t.click('[aria-label="Back"]');
    await t.sees('Learn from my history');
    await t.click('[aria-label="Back"]');
    await t.sees('See this cycle');
    // A new screen takes the place of the ones we left.
    await t.click('[aria-label="Settings"]');
    await t.sees('Learn from my history');
    assert.equal(await t.page.evaluate(() => history.length), length);
    // With no screen before it, Back still goes home.
    await t.open(STATES.home, '#/settings');
    await t.click('[aria-label="Back"]');
    await t.sees('See this cycle');
  },

  async 'a double tap logs one start'(t) {
    await t.open(STATES.home);
    const point = await (await t.page.waitForSelector('.dock .btn')).clickablePoint();
    await t.page.touchscreen.tap(point.x, point.y);
    await wait(100);
    await t.page.touchscreen.tap(point.x, point.y);
    await wait(100);
    assert.deepEqual((await t.data()).periods.at(-1), { start: TODAY, end: '2026-12-15', auto: true });
  },

  async 'the message goes away, also after the pointer was on it'(t) {
    await t.open(STATES.home);
    await t.press('Period started today');
    const point = await (await t.page.waitForSelector('.snack')).clickablePoint();
    await t.page.mouse.move(point.x, point.y);
    await t.page.evaluate(() => (location.hash = '#/settings'));
    await t.sees('Learn from my history');
    await t.page.mouse.move(5, 5);
    await wait(10_300);
    assert.equal(await t.page.$('.snack'), null);
  },

  async 'an old first period does not ask about reminders'(t) {
    await t.open(STATES.empty);
    await t.click('[aria-label="Previous month"]');
    await t.click('[aria-label="Previous month"]');
    await t.click('[aria-label^="Monday 12 October"]');
    await t.press('Period started this day');
    await t.sees('No period logged since');
    await wait(1400);
    assert.equal(await t.page.$('dialog'), null);
  },

  async 'an edit from History goes back there, and a tap outside closes a sheet'(t) {
    await t.open(STATES.home, '#/history');
    await t.click('button.row');
    await t.sees('Edit dates');
    await t.page.touchscreen.tap(200, 60);
    await until('closed', async () => !(await t.page.$('dialog')));
    await t.click('button.row');
    await t.press('Edit dates');
    await t.sees('First day Mon 30 Nov');
    await t.press('Cancel');
    await t.sees('Your average cycle');
  },

  async 'the focus is never lost'(t) {
    const at = (text) => until(`focus on ${text}`, () => t.page.evaluate((x) => document.activeElement.textContent.trim() === x, text));
    const enter = async (text) => {
      await t.page.evaluate((x) => [...document.querySelectorAll('button')].findLast((b) => b.textContent.trim() === x).focus(), text);
      await t.page.keyboard.press('Enter');
    };
    await t.open(STATES.home);
    await enter('See this cycle');
    await t.sees('Likely ovulation');
    await t.page.keyboard.press('Escape');
    await at('See this cycle');
    await enter('Period started today');
    await t.sees('Period ended today');
    await at('Period ended today');
    await enter('Undo');
    await at('Period started today');
    await t.open(STATES.home, '#/history');
    await t.page.focus('button.row');
    await t.page.keyboard.press('Enter');
    await t.sees('Edit dates');
    await enter('Remove');
    await t.sees('Remove this period?');
    await until('focus in the alert', () => t.page.evaluate(() => Boolean(document.activeElement.closest('[role=alertdialog]'))));
    await t.page.keyboard.press('Escape');
    await until('focus on the row', () => t.page.evaluate(() => document.activeElement.matches('button.row')));
  },

  async 'plain http copies the summary too'(t) {
    await t.open(STATES.home, '#/history');
    await t.page.evaluate(() => {
      for (const k of ['share', 'clipboard']) Object.defineProperty(navigator, k, { configurable: true, value: undefined });
      window.addEventListener('copy', (e) => (window.copied = e.clipboardData.getData('text/plain')));
    });
    await t.click('[aria-label="Share a summary"]');
    await t.press('Copy');
    await t.sees('Summary copied');
    assert.match(await t.page.evaluate(() => window.copied), /^My periods, 11 Dec 2026/);
  },

  async 'remove from History, with Undo'(t) {
    await t.open(STATES.home, '#/history');
    await t.click('.row');
    await t.press('Remove');
    await t.sees('Remove this period?');
    await t.press('Remove');
    assert.equal((await t.data()).periods.length, 3);
    await t.press('Undo');
    assert.deepEqual((await t.data()).periods, SAMPLE);
  },

  async 'the keyboard can do it all'(t) {
    await t.open(STATES.home);
    await t.page.focus('[aria-current="date"]');
    await t.page.keyboard.press('ArrowUp');
    await until('focus', () => t.page.evaluate(() => document.activeElement.ariaLabel?.startsWith('Friday 4 December')));
    await t.page.keyboard.press('Enter');
    await t.sees('Period, day 5');
    await t.press('Remove');
    await t.sees('Remove this period?');
    await t.page.keyboard.press('Escape');
    await until('closed', async () => !(await t.page.$('dialog')));
    assert.equal(await t.page.evaluate(() => document.activeElement.textContent.trim()), 'Remove');
    assert.equal((await t.data()).periods.length, 4);
  },

  async 'export, clear, then restore'(t) {
    await t.open(STATES.home, '#/settings');
    await t.press('Export my data', true);
    const file = await t.download('.json');
    await t.sees('Last copy: 11 Dec');
    await t.press('Delete all data');
    await t.press('Delete all data');
    await t.sees('Agree and start');
    assert.equal(await t.page.evaluate(() => localStorage.length), 0);
    await t.press('Agree and start');
    await t.press('Continue');
    await t.press('Skip for now');
    await t.click('[aria-label="Settings"]');
    const input = await t.page.waitForSelector('input[type=file]');
    const bad = join(temp, 'bad.json');
    writeFileSync(bad, '{"periods":[]}');
    await input.uploadFile(bad);
    await t.sees('Not a Ripple file');
    await t.press('OK');
    const good = join(temp, 'good.json');
    writeFileSync(good, file);
    await input.uploadFile(good);
    await t.press('Restore');
    await until('restore', async () => (await t.data()).periods.length === 4);
  },

  async 'data it cannot read is kept'(t) {
    const old = '{"app":"ripple","version":9,"periods":[]}';
    await t.open(old);
    await t.sees('Your data cannot be read');
    await t.press('Save a copy');
    assert.equal(await t.download('.json'), old);
    await t.press('Close');
    await t.press('Agree and start');
    assert.equal(await t.page.evaluate(() => localStorage.getItem('ripple-unreadable')), old);
  },

  async 'a failed save says so'(t) {
    await t.open(STATES.empty);
    await t.page.evaluate(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException('full', 'QuotaExceededError');
      };
    });
    await t.press('Period started today');
    await t.sees('Not saved');
    assert.equal(await t.page.$('.snack'), null);
  },

  async 'Undo waits until an edit is closed'(t) {
    await t.open(STATES.home);
    for (let i = 0; i < 2; i++) {
      await t.click('[aria-label^="Wednesday 2 December"]');
      await t.press('Edit dates');
      assert.ok(await t.page.evaluate(() => document.activeElement.matches('.info')));
      await t.click('[aria-label="First day: one day later"]');
      if (i === 0) await t.press('Save 4 days');
    }
    assert.equal(await t.page.$('.snack'), null);
    await t.press('Cancel');
    await t.press('Undo');
    assert.deepEqual((await t.data()).periods, SAMPLE);
  },

  async 'History shares a summary, after showing it'(t) {
    await t.open(STATES.home, '#/history');
    await t.page.evaluate(() => {
      Object.defineProperty(navigator, 'share', { configurable: true, value: async (d) => void (window.shared = d.text) });
    });
    await t.click('[aria-label="Share a summary"]');
    await t.sees('Average cycle: 28 days (27 to 29)');
    await t.press('Share');
    assert.match(await t.page.evaluate(() => window.shared), /^My periods, 11 Dec 2026/);
  },

  async 'works offline after one visit'(t) {
    await t.open(STATES.home);
    await t.page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await until('control', () => t.page.evaluate(() => Boolean(navigator.serviceWorker.controller)));
    await t.page.setOfflineMode(true);
    await t.page.reload();
    await t.sees('17 days until your period');
    assert.equal(await t.page.evaluate(() => document.fonts.load('16px Nunito').then((f) => f.length)), 1);
    await t.page.setOfflineMode(false);
  },
};

const PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true };

async function run(browser, name, test) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  page.setDefaultTimeout(4000);
  const folder = mkdtempSync(join(temp, 'd-'));
  const problems = [];
  page.on('pageerror', (e) => problems.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  page.on('request', (r) => {
    if (!r.url().startsWith(base) && !r.url().startsWith('blob:')) problems.push(`sent a request to ${r.url()}`);
    if (r.method() !== 'GET') problems.push(`${r.method()} ${r.url()}`);
  });
  await page.setViewport(PHONE);
  await page.evaluateOnNewDocument(clock(TODAY));
  const cdp = await page.createCDPSession();
  await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: folder, browserContextId: context.id });

  const t = {
    page,
    async open(data, hash = '') {
      await page.goto(`${base}/icon.svg`);
      await page.evaluate((d) => (localStorage.clear(), d && localStorage.setItem('ripple', d)), data);
      await page.goto(`${base}/${hash}`);
      await page.waitForSelector('h1');
    },
    async click(selector) {
      const el = await page.waitForSelector(selector, { visible: true });
      // A sheet slides up for 0.28 s. Tap where the button ends up, as a person would.
      await el.evaluate((n) => Promise.all((n.closest('dialog')?.getAnimations() ?? []).map((a) => a.finished)).then(() => {}));
      await el.tap();
    },
    press: (text, starts = false) =>
      t.click(`::-p-xpath((//*[self::button or self::a][${starts ? `starts-with(normalize-space(),"${text}")` : `normalize-space()="${text}"`}])[last()])`),
    sees: (text) => until(`"${text}"`, () => page.evaluate((x) => document.body.innerText.replace(/\s+/g, ' ').includes(x), text)),
    data: () => page.evaluate(() => JSON.parse(localStorage.getItem('ripple'))),
    async drag(from, to, during) {
      const point = async (label) => (await page.waitForSelector(`[aria-label^="${label}"]`)).clickablePoint();
      const a = await point(from);
      const b = await point(to);
      const touch = await page.touchscreen.touchStart(a.x, a.y);
      for (let i = 1; i <= 8; i++) await touch.move(a.x + ((b.x - a.x) * i) / 8, a.y + ((b.y - a.y) * i) / 8);
      await during?.();
      await touch.end();
      // Emulated Chromium drops the first tap after a drag on any `touch-action: none` area. Spend it on the title.
      await page.touchscreen.tap(60, 45);
    },
    download: (ext) =>
      until(`a ${ext} file`, () => {
        const f = readdirSync(folder).find((n) => n.endsWith(ext));
        return f && readFileSync(join(folder, f), 'utf8');
      }),
  };
  try {
    await test(t);
    assert.deepEqual(problems, []);
    console.log(`ok    ${name}`);
    return true;
  } catch (e) {
    if (process.env.SHOTS) await page.screenshot({ path: join(process.env.SHOTS, `${name.replace(/\W+/g, '-')}.png`) });
    if (process.env.NOWAIT) console.log('sheet still open:', await page.evaluate(() => Boolean(document.querySelector('dialog[open]'))));
    console.log(`FAIL  ${name}\n      ${e.message.split('\n').slice(0, 8).join('\n      ')}`);
    return false;
  } finally {
    await context.close();
  }
}

let browser;
let passed = true;
try {
  await until('server', () => fetch(base).then((r) => r.ok, () => false));
  browser = await puppeteer.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox'], userDataDir: join(temp, 'chromium') });
  const only = process.argv[2];
  const queue = Object.entries(tests).filter(([name]) => !only || name.includes(only));
  const worker = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) if (!(await run(browser, ...next))) passed = false;
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
} finally {
  await browser?.close();
  server.kill();
  rmSync(temp, { recursive: true, force: true });
}
process.exit(passed ? 0 : 1);
