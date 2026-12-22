import type { Day } from './day.ts';
import { byStart, length, MAX_DAYS, type Period } from './periods.ts';

export type Phase = 'menstrual' | 'follicular' | 'ovulation' | 'luteal';
export type Lengths = { periodLen: number; cycleLen: number; learn: boolean };

const MIN_GAP = 15;
const MAX_GAP = 60;
const STALE_AFTER = 10;

const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;

function median(list: number[]): number {
  const s = [...list].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

// Days from one start to the next, or null if a period was probably not logged.
export function gap(before: Period | undefined, p: Period): number | null {
  if (!before) return null;
  const n = p.start - before.start;
  return n >= MIN_GAP && n <= MAX_GAP ? n : null;
}

export type Stats = {
  periodLen: number;
  cycleLen: number;
  cycles: number;
  // True until there are two real cycles to learn from.
  estimate: boolean;
  irregular: boolean;
  // The shortest and the longest cycle, or null for an estimate.
  spread: [number, number] | null;
};

export function stats(list: Period[], usual: Lengths): Stats {
  const ps = byStart(list);
  const gaps = ps
    .map((p, i) => gap(ps[i - 1], p))
    .filter((g) => g !== null)
    .slice(-6);
  if (!usual.learn || gaps.length < 2) {
    return { periodLen: usual.periodLen, cycleLen: usual.cycleLen, cycles: gaps.length, estimate: true, irregular: false, spread: null };
  }
  const mid = median(gaps);
  const near = gaps.length >= 3 ? gaps.filter((g) => Math.abs(g - mid) <= 8) : gaps;
  const lens = ps
    // A guessed end says nothing about the user.
    .filter((p) => !p.auto)
    .slice(-6)
    .map((p) => p.end - p.start + 1);
  return {
    periodLen: lens.length ? Math.min(10, Math.max(2, Math.round(mean(lens)))) : usual.periodLen,
    cycleLen: Math.round(mean(near.length ? near : gaps)),
    cycles: gaps.length,
    estimate: false,
    irregular: Math.max(...gaps) - Math.min(...gaps) > 9,
    spread: [Math.min(...gaps), Math.max(...gaps)],
  };
}

// `day` counts from 1. Likely ovulation is 14 days before the next start, shown as 3 days.
export function phaseOn(day: number, cycleLen: number, periodLen: number): Phase {
  if (day <= periodLen) return 'menstrual';
  if (day < cycleLen - 14) return 'follicular';
  if (day <= cycleLen - 12) return 'ovulation';
  return 'luteal';
}

export type Segment = { phase: Phase; from: number; days: number };

export function segments(cycleLen: number, periodLen: number): Segment[] {
  const out: Segment[] = [];
  for (let d = 1; d <= cycleLen; d++) {
    const phase = phaseOn(d, cycleLen, periodLen);
    const last = out.at(-1);
    if (last?.phase === phase) last.days++;
    else out.push({ phase, from: d - 1, days: 1 });
  }
  return out;
}

export type Outlook =
  | { kind: 'none' }
  // More than 10 days late: stop counting and predicting.
  | { kind: 'stale'; last: Period }
  | { kind: 'late'; last: Period; next: Day; late: number }
  | {
      kind: 'period' | 'waiting' | 'due';
      last: Period;
      next: Day;
      until: number;
      day: number;
      phase: Phase;
      // The next likely ovulation days that are not over yet.
      ovulation: [Day, Day];
      luteal: Day;
    };

export function outlook(list: Period[], today: Day, st: Stats): Outlook {
  const last = byStart(list).at(-1);
  if (!last) return { kind: 'none' };
  const next = last.start + st.cycleLen;
  const until = next - today;
  const inPeriod = today <= last.end;
  if (!inPeriod && until < -STALE_AFTER) return { kind: 'stale', last };
  if (!inPeriod && until < 0) return { kind: 'late', last, next, late: -until };
  // At least 1: after a trip or a clock change, the last start can be tomorrow.
  const day = Math.max(1, today - last.start + 1);
  let likely = next - 14;
  while (likely + 1 < today) likely += st.cycleLen;
  return {
    kind: inPeriod ? 'period' : until === 0 ? 'due' : 'waiting',
    last,
    next,
    until,
    day,
    phase: inPeriod ? 'menstrual' : phaseOn(Math.max(day, length(last) + 1), st.cycleLen, length(last)),
    ovulation: [likely - 1, likely + 1],
    luteal: likely + 2,
  };
}

// The dates of each phase in the cycle that runs now. A phase with no days is left out.
export function cycleDays(out: { last: Period; next: Day }): { phase: Phase; from: Day; to: Day }[] {
  const { last, next } = out;
  const after = last.end + 1;
  const list: { phase: Phase; from: Day; to: Day }[] = [
    { phase: 'menstrual', from: last.start, to: last.end },
    { phase: 'follicular', from: after, to: next - 16 },
    { phase: 'ovulation', from: Math.max(after, next - 15), to: next - 13 },
    { phase: 'luteal', from: Math.max(after, next - 12), to: next - 1 },
  ];
  return list.filter((p) => p.from <= p.to);
}

export type Kind = 'period' | 'expected' | 'ovulation' | 'luteal';
// `ahead` is 0 for the past and the current cycle, then 1 and 2. Later cycles look fainter.
export type Mark = { kind: Kind; ahead: number };

const RANK: Record<Kind, number> = { period: 4, expected: 3, ovulation: 2, luteal: 1 };

export function marks(list: Period[], today: Day, st: Stats): Map<Day, Mark> {
  const map = new Map<Day, Mark>();
  const set = (day: Day, kind: Kind, ahead = 0) => {
    const old = map.get(day);
    if (!old || RANK[kind] > RANK[old.kind]) map.set(day, { kind, ahead });
  };
  const secondHalf = (after: Day, next: Day, ahead = 0) => {
    for (let d = next - 15; d < next; d++) if (d > after) set(d, d <= next - 13 ? 'ovulation' : 'luteal', ahead);
  };

  const ps = byStart(list);
  ps.forEach((p, i) => {
    for (let d = p.start; d <= p.end; d++) set(d, d > today ? 'expected' : 'period');
    const next = ps[i + 1];
    if (next && gap(p, next) !== null) secondHalf(p.end, next.start);
  });

  const out = outlook(list, today, st);
  if (out.kind === 'none' || out.kind === 'stale') return map;
  // Dates do not slide while a period is late: show this cycle and nothing after it.
  const cycles = out.kind === 'late' ? 1 : 3;
  const slack = st.irregular ? 1 : 0;
  for (let k = 0; k < cycles; k++) {
    const next = out.next + k * st.cycleLen;
    for (let d = next - slack; d < next + st.periodLen + slack; d++) {
      // The extra days of an irregular cycle look as unsure as a later cycle.
      const extra = d < next || d >= next + st.periodLen;
      set(d, 'expected', extra ? Math.max(k, 1) : k);
    }
    secondHalf(k === 0 ? out.last.end : next - st.cycleLen + st.periodLen - 1, next, k);
  }
  return map;
}

// "Still going" is offered for two days after a period ends.
export const justEnded = (last: Period, today: Day): boolean =>
  today > last.end && today - last.end <= 2 && today - last.start < MAX_DAYS;
