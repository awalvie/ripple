// Drives the app through every screen for uicheck (`just audit`).
import { clock, STATES, TODAY } from './states.mjs';

export const modes = [{ name: 'default', initScript: clock(TODAY) }];

export default async function walk({ page, base, state }) {
  // iPhones get steps to install the app.
  await page.evaluateOnNewDocument(() => location.hash === '#/settings' && Object.defineProperty(navigator, 'userAgent', { value: 'iPhone' }));
  const open = async (data, hash = '') => {
    await page.goto(`${base}/icon.svg`);
    await page.evaluate((d) => (localStorage.clear(), d && localStorage.setItem('ripple', d)), data);
    await page.goto(`${base}/${hash}`, { waitUntil: 'load' });
    await page.waitForSelector('h1', { timeout: 4000 });
  };
  const click = async (selector) => {
    const el = await page.waitForSelector(selector, { visible: true, timeout: 4000 });
    await el.evaluate((n) => n.scrollIntoView({ block: 'center' }));
    await el.click();
  };
  const press = (text) => click(`::-p-xpath(//*[self::button or self::a][normalize-space()="${text}"])`);
  const day = (label) => click(`[aria-label^="${label}"]`);

  await open(null);
  await state('welcome');
  await press('Privacy policy');
  await state('privacy');
  await click('[aria-label="Back"]');
  await press('Agree and start');
  await state('lengths');
  await press('Continue');
  await state('last period');
  await day('Wednesday 9 December');
  await press('Done');
  await page.waitForSelector('dialog', { timeout: 4000 });
  await state('reminder sheet');
  await press('Not now');
  await state('first period saved');

  for (const name of ['home', 'progress', 'ended', 'due', 'late', 'stale', 'empty', 'irregular', 'long']) {
    await open(STATES[name]);
    await state(name);
  }

  await open(STATES.home);
  await press('See this cycle');
  await state('cycle sheet');
  await click('dialog [aria-label="Close"]');
  await day('Monday 14 December');
  await state('day selected');
  await day('Wednesday 2 December');
  await state('period day selected');
  await press('Edit dates');
  await state('edit dates');
  await press('Cancel');
  await day('Wednesday 2 December');
  await press('Remove');
  await state('remove');

  await open(STATES.home, '#/settings');
  await state('settings');
  await press('Delete all data');
  await state('clear');
  await open(STATES.empty, '#/settings');
  await state('settings, no data');
  await open(STATES.long, '#/history');
  await state('history');
  await click('[aria-label="Share a summary"]');
  await state('share sheet');
  await open(STATES.home, '#/settings');
  await click('::-p-xpath(//button[.//b="Add to Home Screen"])');
  await state('install sheet');
  await open(STATES.empty, '#/history');
  await state('history, no data');
}
