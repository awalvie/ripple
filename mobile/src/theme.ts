import { createContext, useContext } from 'react';

// The same colours as web/src/tokens.css. A test compares them.
const light = {
  ground: '#fff4f8',
  surface: '#ffffff',
  ink: '#3d2233',
  'ink-2': '#7a5668',
  title: '#7a2450',
  pink: '#c2417a',
  'pink-press': '#a93266',
  'on-pink': '#ffffff',
  baby: '#fad4e3',
  soft: '#fbdce8',
  'soft-press': '#f6c8da',
  'phase-menstrual': '#c2417a',
  'phase-follicular': '#a98bd6',
  'phase-ovulation': '#0b5f5d',
  'phase-luteal': '#2a9d94',
  expect: '#f9cddd',
  'teal-ink': '#0a4a49',
  ovulation: '#86cfc8',
  mint: '#d0edea',
  amber: '#fde9c4',
  'amber-ink': '#7a4b0a',
  snack: '#3d2233',
  'snack-ink': '#ffffff',
  'snack-act': '#fbdce8',
};

export type Colours = typeof light;

const dark: Colours = {
  ground: '#1b0f1e',
  surface: '#2e1b32',
  ink: '#fbeef5',
  'ink-2': '#d6b8cb',
  title: '#ffcbe0',
  pink: '#c9437f',
  'pink-press': '#b0356a',
  'on-pink': '#ffffff',
  baby: '#552750',
  soft: '#573057',
  'soft-press': '#6d3e6c',
  'phase-menstrual': '#e25a98',
  'phase-follicular': '#c0a4ee',
  'phase-ovulation': '#8debe0',
  'phase-luteal': '#45bdb1',
  expect: '#6b345a',
  'teal-ink': '#e2fbf7',
  ovulation: '#2a7d7e',
  mint: '#1d4a52',
  amber: '#52380c',
  'amber-ink': '#ffdc99',
  snack: '#fbeef5',
  'snack-ink': '#3d2233',
  'snack-act': '#7a2450',
};

export const themes = { light, dark };
export const Theme = createContext<Colours>(light);
export const useColours = () => useContext(Theme);
