import { fromISO, toISO } from './day.ts';
import { byStart, type Period } from './periods.ts';

export const THEMES = ['auto', 'light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];

export type Settings = {
  // `auto` follows the device.
  theme: Theme;
  periodLen: number;
  cycleLen: number;
  learn: boolean;
  remindTomorrow: boolean;
  remindLate: boolean;
  remindDetails: boolean;
  // The reminder sheet shows once.
  asked: boolean;
  // The drag hint shows until the first drag.
  dragged: boolean;
  // What the phone's calendar holds now. Empty if nothing was added.
  calendar: string;
  // The date of the last exported copy, or empty.
  copied: string;
};

export type Data = { consentAt: string; onboarded: boolean; periods: Period[]; settings: Settings };

export const LIMITS = { periodLen: [2, 10], cycleLen: [20, 60] } as const;

export const empty = (): Data => ({
  consentAt: '',
  onboarded: false,
  periods: [],
  settings: {
    theme: 'auto',
    periodLen: 5,
    cycleLen: 28,
    learn: true,
    remindTomorrow: false,
    remindLate: false,
    remindDetails: false,
    asked: false,
    dragged: false,
    calendar: '',
    copied: '',
  },
});

export function serialize(data: Data): string {
  const periods = data.periods.map((p) => ({ start: toISO(p.start), end: toISO(p.end), auto: p.auto }));
  return JSON.stringify({ app: 'ripple', version: 1, ...data, periods }, null, 2);
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

// Reads saved data or an exported file. Returns null if it is not Ripple data.
// Dates after today are fine: a trip or a corrected clock can put a real entry in the future.
export function parse(text: string): Data | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isRecord(raw) || raw.app !== 'ripple' || raw.version !== 1 || !Array.isArray(raw.periods)) return null;

  const periods: Period[] = [];
  for (const p of raw.periods as unknown[]) {
    if (!isRecord(p)) return null;
    const start = fromISO(p.start);
    const end = fromISO(p.end);
    if (start === null || end === null || end < start || end - start > 366) return null;
    periods.push({ start, end, auto: p.auto === true });
  }
  const sorted = byStart(periods);
  if (sorted.some((p, i) => i > 0 && p.start <= sorted[i - 1]!.end)) return null;

  const data = empty();
  data.periods = sorted;
  data.onboarded = raw.onboarded === true;
  if (typeof raw.consentAt === 'string') data.consentAt = raw.consentAt;
  const from = isRecord(raw.settings) ? raw.settings : {};
  const to = data.settings;
  for (const key of ['learn', 'remindTomorrow', 'remindLate', 'remindDetails', 'asked', 'dragged'] as const) {
    if (typeof from[key] === 'boolean') to[key] = from[key];
  }
  for (const key of ['periodLen', 'cycleLen'] as const) {
    const [min, max] = LIMITS[key];
    const v = from[key];
    if (typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max) to[key] = v;
  }
  to.theme = THEMES.find((t) => t === from.theme) ?? 'auto';
  if (typeof from.calendar === 'string') to.calendar = from.calendar;
  if (fromISO(from.copied) !== null) to.copied = from.copied as string;
  return data;
}
