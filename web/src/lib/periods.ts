import type { Day } from './day.ts';

export type Period = {
  start: Day;
  end: Day;
  // The user gave only the start. The end is a guess and may be after today.
  auto: boolean;
};

// The most days in one drag.
export const MAX_DAYS = 14;
// Joined periods can be longer than one drag, up to this.
export const MAX_JOINED = 31;

export const byStart = (list: Period[]): Period[] => [...list].sort((a, b) => a.start - b.start);

// True while the user has not said that the period ended.
export const runs = (p: Period, today: Day): boolean => p.auto && p.start <= today && p.end >= today;
// The last day to show: a guess after today is not a fact.
export const lastDay = (p: Period, today: Day): Day => Math.max(p.start, Math.min(p.end, today));
// The app guessed the last day, and the user never confirmed it.
export const guessed = (p: Period, today: Day): boolean => p.auto && p.end < today;
export const length = (p: { start: Day; end: Day }): number => p.end - p.start + 1;

// A period with only a start. The guess stops before the next period. If the day only adds to a period before it, it adds one day.
export function begin(list: Period[], day: Day, periodLen: number): Period {
  const grows = list.some((p) => p.end === day - 1);
  const next = byStart(list).find((p) => p.start > day);
  const end = grows ? day : Math.min(day + periodLen - 1, next ? next.start - 2 : Infinity);
  return { start: day, end: Math.max(day, end), auto: true };
}

// Adds a period. `replace` is the start of the period being edited.
// Periods that overlap or touch become one. No day is filled in without a question: see `nearby`.
export function put(list: Period[], add: Period, today: Day, replace: Day | null = null): Period[] {
  let { start, end } = add;
  let merged = false;
  let running = runs(add, today);
  const keep: Period[] = [];
  for (const p of byStart(list)) {
    if (p.start === replace) continue;
    if (p.end >= start - 1 && p.start <= end + 1) {
      start = Math.min(start, p.start);
      end = Math.max(end, p.end);
      merged = true;
      running ||= runs(p, today);
    } else keep.push(p);
  }
  // Joined periods still run if one of them did.
  const auto = merged ? running : add.auto;
  if (merged || !auto) end = Math.max(start, Math.min(end, today));
  return byStart([...keep, { start, end, auto }]);
}

// A period 1 to 5 free days away may be the same one. The app asks.
export function nearby(list: Period[], add: Period, replace: Day | null = null): Period | null {
  // `put` joins these without a question.
  if (list.some((p) => p.start !== replace && p.end >= add.start - 1 && p.start <= add.end + 1)) return null;
  return (
    list.find((p) => {
      if (p.start === replace) return false;
      const gap = p.end < add.start ? add.start - p.end - 1 : p.start - add.end - 1;
      const joined = Math.max(p.end, add.end) - Math.min(p.start, add.start) + 1;
      return gap >= 1 && gap <= 5 && joined <= MAX_DAYS;
    }) ?? null
  );
}

export function join(a: Period, b: Period, today: Day): Period {
  const auto = runs(a, today) || runs(b, today);
  return { start: Math.min(a.start, b.start), end: auto ? today : Math.max(a.end, b.end), auto };
}

// A drag that starts on a period moves one end of it. Returns the end that stays.
// From the first or last day, that end moves. From a day between them, the drag's direction decides.
export function anchorOf(p: { start: Day; end: Day }, from: Day, to: Day): Day {
  if (p.start === p.end) return p.start;
  if (from < p.start) return p.end;
  if (from > p.end) return p.start;
  if (from === p.end) return p.start;
  if (from === p.start) return p.end;
  return to >= from ? p.start : p.end;
}

export const periodOn = (list: Period[], day: Day): Period | undefined => list.find((p) => day >= p.start && day <= p.end);

// Joined periods are longer than one drag. An edit does not cut them.
export function maxDays(list: Period[], replace: Day | null): number {
  const old = list.find((p) => p.start === replace);
  const days = old ? length(old) : 0;
  return days >= MAX_DAYS ? Math.max(MAX_JOINED, days) : MAX_DAYS;
}

// Keeps a range inside the rules. `anchor` stays where it is. `note` says what was cut.
export function fit(anchor: Day, other: Day, max: number, today: Day): { start: Day; end: Day; note: string } {
  let end = other;
  let note = '';
  if (end > today) {
    end = today;
    note = 'Up to today only';
  }
  if (Math.abs(end - anchor) >= max) {
    end = anchor + (end > anchor ? max - 1 : 1 - max);
    note = `Up to ${max} days`;
  }
  return { start: Math.min(anchor, end), end: Math.max(anchor, end), note };
}
