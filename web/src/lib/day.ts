// A Day is a local calendar date, stored as the number of days since 1 Jan 1970.
// It has no time and no time zone, so travel never moves a period.
export type Day = number;

const MS = 86_400_000;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const fromYMD = (y: number, m: number, d: number): Day => Math.round(Date.UTC(y, m, d) / MS);

export function today(now = new Date()): Day {
  return fromYMD(now.getFullYear(), now.getMonth(), now.getDate());
}

export function parts(day: Day) {
  const d = new Date(day * MS);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), wd: d.getUTCDay() };
}

export const toISO = (day: Day): string => new Date(day * MS).toISOString().slice(0, 10);

// Returns null if the text is not a real date.
export function fromISO(text: unknown): Day | null {
  if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
  const day = Date.parse(`${text}T00:00:00Z`) / MS;
  return Number.isInteger(day) && toISO(day) === text ? day : null;
}

const at = (list: string[], i: number) => list[i] ?? '';

// "8 Dec"
export function short(day: Day): string {
  const p = parts(day);
  return `${p.d} ${at(MONTHS, p.m).slice(0, 3)}`;
}

// "Mon 28 Dec"
// Keeps a date on one line.
export const whole = (text: string): string => text.replaceAll(' ', '\u00a0');
export const medium = (day: Day): string => `${at(WEEKDAYS, parts(day).wd).slice(0, 3)} ${short(day)}`;

// "Monday 14 December"
export function long(day: Day): string {
  const p = parts(day);
  return `${at(WEEKDAYS, p.wd)} ${p.d} ${at(MONTHS, p.m)}`;
}

// "8 Dec – 11 Dec", or "8 Dec" for one day
export const range = (a: Day, b: Day): string => (a === b ? short(a) : `${short(a)} – ${short(b)}`);

export const monthTitle = (y: number, m: number): string => `${at(MONTHS, m)} ${y}`;

// The whole weeks, from Monday, that show a month: the first and the last day.
export function weeks(y: number, m: number): [Day, Day] {
  const first = fromYMD(y, m, 1);
  const last = fromYMD(y, m + 1, 0);
  return [first - ((parts(first).wd + 6) % 7), last + ((7 - parts(last).wd) % 7)];
}

export const days = (n: number): string => `${n} ${n === 1 ? 'day' : 'days'}`;
