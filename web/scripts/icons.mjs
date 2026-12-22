// Draws the PNG icons from public/icon.svg. Run after the logo changes: `just icons`.
import { readFileSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const svg = readFileSync('public/icon.svg', 'utf8');
const square = svg.replace(/ rx="\d+"/, '');
const browser = await puppeteer.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox'] });
const page = await browser.newPage();
for (const [name, size, art] of [
  ['icon-192', 192, svg],
  ['icon-512', 512, svg],
  ['icon-maskable-512', 512, square],
  ['icon-180', 180, square],
]) {
  await page.setViewport({ width: size, height: size });
  await page.setContent(`<style>*{margin:0}svg{display:block;width:100vw}</style>${art}`);
  await page.screenshot({ path: `public/${name}.png`, omitBackground: true });
}
await browser.close();
