import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { themes } from './theme.ts';

const css = readFileSync(new URL('../../web/src/tokens.css', import.meta.url), 'utf8');

it('has the colours of the web app', () => {
  for (const name of Object.keys(themes.light) as (keyof typeof themes.light)[]) {
    const value = new RegExp(`--${name}: (?:light-dark\\((#\\w+), (#\\w+)\\)|(#\\w+));`).exec(css);
    expect([name, themes.light[name], themes.dark[name]]).toEqual([name, value?.[1] ?? value?.[3], value?.[2] ?? value?.[3]]);
  }
});
