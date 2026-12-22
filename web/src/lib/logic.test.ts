import { describe, expect, it } from 'vitest';
import { cycleDays, marks, outlook, phaseOn, segments, stats } from './cycle.ts';
import { empty, parse, serialize } from './data.ts';
import { fromISO, long, range, today as localToday, toISO, type Day } from './day.ts';
import { anchorOf, begin, fit, join, maxDays, nearby, put, type Period } from './periods.ts';
import { summary } from './summary.ts';
import { added, calendarFile, isOld, leftovers, reminders } from './reminders.ts';

const d = (text: string): Day => {
  const day = fromISO(text);
  if (day === null) throw new Error(text);
  return day;
};
const p = (start: string, end: string, auto = false): Period => ({ start: d(start), end: d(end), auto });
const usual = { periodLen: 5, cycleLen: 28, learn: true };
const TODAY = d('2026-12-11');
// The sample data in the design's content file.
const sample = [p('2026-09-07', '2026-09-11'), p('2026-10-04', '2026-10-08'), p('2026-11-02', '2026-11-06'), p('2026-11-30', '2026-12-04')];
const starts = (gaps: number[]): Period[] => {
  let start = d('2026-01-01');
  return [0, ...gaps].map((g) => ({ start: (start += g), end: start + 4, auto: false }));
};

describe('dates', () => {
  it('reads real dates only', () => {
    expect(fromISO('2026-02-30')).toBeNull();
    expect(fromISO('nope')).toBeNull();
    expect(toISO(d('2024-02-29'))).toBe('2024-02-29');
  });
  it('uses the local date late at night', () => {
    expect(toISO(localToday(new Date(2026, 11, 11, 23, 59)))).toBe('2026-12-11');
    expect(toISO(localToday(new Date(2026, 11, 11, 0, 1)))).toBe('2026-12-11');
  });
  it('formats as in the design', () => {
    expect(long(d('2026-12-14'))).toBe('Monday 14 December');
    expect(range(d('2026-09-07'), d('2026-09-11'))).toBe('7 Sep – 11 Sep');
  });
});

describe('prediction', () => {
  it('matches the sample data in the design', () => {
    const st = stats(sample, usual);
    expect(st).toMatchObject({ periodLen: 5, cycleLen: 28, estimate: false, irregular: false, spread: [27, 29] });
    const out = outlook(sample, TODAY, st);
    expect(out).toMatchObject({ kind: 'waiting', day: 12, until: 17, phase: 'follicular', next: d('2026-12-28'), luteal: d('2026-12-16') });
    if (out.kind === 'waiting') expect(out.ovulation.map(toISO)).toEqual(['2026-12-13', '2026-12-15']);
  });
  it('uses the usual lengths until there are two cycles', () => {
    const own = { ...usual, periodLen: 6, cycleLen: 31 };
    expect(stats(starts([26]), own)).toMatchObject({ periodLen: 6, cycleLen: 31, estimate: true });
    expect(stats(starts([26, 26]), own)).toMatchObject({ periodLen: 5, cycleLen: 26, estimate: false });
    expect(stats(starts([26, 26]), { ...own, learn: false })).toMatchObject({ cycleLen: 31, estimate: true });
  });
  it('leaves out gaps from missed logs and far values', () => {
    expect(stats(starts([28, 90, 28]), usual).cycleLen).toBe(28);
    expect(stats(starts([28, 28, 45]), usual)).toMatchObject({ cycleLen: 28, irregular: true });
  });
  it('uses the last six cycles', () => {
    expect(stats(starts([40, 40, 28, 28, 28, 28, 28, 28]), usual).cycleLen).toBe(28);
  });
  it('counts late days, then stops', () => {
    const st = stats(sample, usual);
    const kind = (iso: string) => outlook(sample, d(iso), st);
    expect(kind('2026-12-28').kind).toBe('due');
    expect(kind('2026-12-31')).toMatchObject({ kind: 'late', late: 3, next: d('2026-12-28') });
    expect(kind('2027-01-07')).toMatchObject({ kind: 'late', late: 10 });
    expect(kind('2027-01-08').kind).toBe('stale');
    expect(outlook([], TODAY, st).kind).toBe('none');
  });
  it('covers every day of any cycle once', () => {
    for (let cycle = 15; cycle <= 60; cycle++) {
      for (let period = 2; period <= 10; period++) {
        const segs = segments(cycle, period);
        expect(segs.reduce((n, s) => n + s.days, 0)).toBe(cycle);
        expect(segs[0]).toMatchObject({ phase: 'menstrual', from: 0, days: period });
      }
    }
    expect(phaseOn(14, 28, 5)).toBe('ovulation');
    expect(phaseOn(17, 28, 5)).toBe('luteal');
  });
});

describe('calendar marks', () => {
  const at = (list: Period[], now: Day, iso: string) => marks(list, now, stats(list, usual)).get(d(iso));
  it('marks each kind of day', () => {
    expect(at(sample, TODAY, '2026-11-30')?.kind).toBe('period');
    expect(at(sample, TODAY, '2026-12-10')).toBeUndefined();
    expect(at(sample, TODAY, '2026-12-13')?.kind).toBe('ovulation');
    expect(at(sample, TODAY, '2026-12-16')?.kind).toBe('luteal');
    expect(at(sample, TODAY, '2026-12-28')).toEqual({ kind: 'expected', ahead: 0 });
    expect(at(sample, TODAY, '2027-01-25')).toEqual({ kind: 'expected', ahead: 1 });
  });
  it('shows no ovulation ahead while late, and nothing ahead when stale', () => {
    const late = d('2026-12-31');
    expect(at(sample, late, '2026-12-28')?.kind).toBe('expected');
    expect([...marks(sample, late, stats(sample, usual))].filter(([day]) => day > d('2027-01-01'))).toEqual([]);
    const stale = d('2027-01-20');
    expect(at(sample, stale, '2026-12-28')).toBeUndefined();
  });
  it('shows the guessed end of a running period as expected', () => {
    const list = [p('2026-12-10', '2026-12-14', true)];
    expect(at(list, TODAY, '2026-12-11')?.kind).toBe('period');
    expect(at(list, TODAY, '2026-12-12')?.kind).toBe('expected');
  });
});

describe('editing periods', () => {
  it('joins periods that overlap or touch, and fills no day', () => {
    const list = [p('2026-12-01', '2026-12-04')];
    expect(put(list, p('2026-12-05', '2026-12-08'), TODAY)).toEqual([p('2026-12-01', '2026-12-08')]);
    expect(put(list, p('2026-12-06', '2026-12-08'), TODAY)).toHaveLength(2);
  });
  it('replaces the edited period, so it can get shorter', () => {
    expect(put(sample, p('2026-12-01', '2026-12-02'), TODAY, d('2026-11-30')).at(-1)).toEqual(p('2026-12-01', '2026-12-02'));
  });
  it('lets only a guessed end be after today', () => {
    expect(put([], p('2026-12-11', '2026-12-15', true), TODAY)[0]?.end).toBe(d('2026-12-15'));
    expect(put([], p('2026-12-10', '2026-12-15'), TODAY)[0]?.end).toBe(TODAY);
    expect(put([p('2026-12-08', '2026-12-10')], p('2026-12-11', '2026-12-15', true), TODAY)).toEqual([p('2026-12-08', '2026-12-11', true)]);
  });
  it('keeps a joined period running if one part still runs', () => {
    const running = [p('2026-12-09', '2026-12-13', true)];
    expect(put(running, p('2026-12-04', '2026-12-08', true), TODAY)).toEqual([p('2026-12-04', '2026-12-11', true)]);
    expect(join(p('2026-12-04', '2026-12-07'), p('2026-12-11', '2026-12-15', true), TODAY).auto).toBe(true);
    expect(join(p('2026-11-04', '2026-11-05', true), p('2026-11-08', '2026-11-09'), TODAY).auto).toBe(false);
  });
  it('begins with a guess that adds no days to other periods', () => {
    const list = [p('2026-11-30', '2026-12-04')];
    expect(begin(list, d('2026-12-05'), 5)).toEqual(p('2026-12-05', '2026-12-05', true));
    expect(put(list, begin(list, d('2026-12-05'), 5), TODAY)).toEqual([p('2026-11-30', '2026-12-05')]);
    expect(begin(list, d('2026-11-28'), 5).end).toBe(d('2026-11-28'));
    expect(begin(list, d('2026-12-10'), 5).end).toBe(d('2026-12-14'));
  });
  it('asks about a period 1 to 5 free days away', () => {
    const list = [p('2026-12-01', '2026-12-04')];
    expect(nearby(list, p('2026-12-05', '2026-12-08'))).toBeNull();
    expect(nearby(list, p('2026-12-06', '2026-12-08'))).toEqual(list[0]);
    expect(nearby(list, p('2026-12-07', '2026-12-08'))).toEqual(list[0]);
    expect(nearby(list, p('2026-12-10', '2026-12-11'))).toEqual(list[0]);
    expect(nearby(list, p('2026-12-11', '2026-12-11'))).toBeNull();
    expect(nearby(list, p('2026-12-07', '2026-12-08'), d('2026-12-01'))).toBeNull();
    expect(join(list[0]!, p('2026-12-07', '2026-12-08'), TODAY)).toEqual(p('2026-12-01', '2026-12-08'));
  });
});

describe('a drag that starts on a period', () => {
  const p = { start: 10, end: 14 };
  it('moves the end it starts on', () => {
    expect(anchorOf(p, 14, 16)).toBe(10);
    expect(anchorOf(p, 14, 12)).toBe(10);
    expect(anchorOf(p, 10, 8)).toBe(14);
    expect(anchorOf(p, 10, 12)).toBe(14);
  });
  it('moves the end it goes towards from a day between', () => {
    expect(anchorOf(p, 12, 16)).toBe(10);
    expect(anchorOf(p, 12, 8)).toBe(14);
  });
  it('grows a period of one day both ways', () => {
    expect(anchorOf({ start: 10, end: 10 }, 10, 12)).toBe(10);
    expect(anchorOf({ start: 10, end: 10 }, 10, 8)).toBe(10);
  });
});

describe('reminders', () => {
  const all = { tomorrow: true, late: true, details: false };
  const out = outlook(sample, TODAY, stats(sample, usual));
  it('makes two, on the days in the design', () => {
    expect(reminders(out, TODAY, 12, all).map((r) => toISO(r.day))).toEqual(['2026-12-27', '2026-12-31']);
  });
  it('skips a time that has passed', () => {
    expect(reminders(out, d('2026-12-27'), 8, all)).toHaveLength(2);
    expect(reminders(out, d('2026-12-27'), 9, all).map((r) => r.id)).toEqual(['late']);
  });
  it('names no health detail unless the user asks for it', () => {
    const file = (details: boolean) => calendarFile(reminders(out, TODAY, 12, { ...all, details }));
    expect(file(false)).not.toMatch(/period/i);
    expect(file(true)).toMatch(/period is expected tomorrow/);
    expect(file(false)).toContain('DTSTART:20261227T090000\r\n');
    expect(file(false).match(/BEGIN:VALARM/g)).toHaveLength(2);
  });
  it('sees when the calendar is out of date', () => {
    const both = reminders(out, TODAY, 12, all);
    const calendar = added(both, '', TODAY);
    expect(isOld(both, '')).toBe(true);
    expect(isOld(both, calendar)).toBe(false);
    // The first reminder has passed. Nothing changed.
    expect(isOld(reminders(out, d('2026-12-28'), 12, all), calendar)).toBe(false);
    expect(isOld(reminders(out, TODAY, 12, { ...all, details: true }), calendar)).toBe(true);
  });
  it('remembers an event for a reminder that was switched off', () => {
    const calendar = added(reminders(out, TODAY, 12, all), '', TODAY);
    const one = reminders(out, TODAY, 12, { ...all, late: false });
    expect(leftovers(one, calendar, TODAY)).toHaveLength(1);
    expect(leftovers(one, added(one, calendar, TODAY), TODAY)).toHaveLength(1);
    expect(leftovers(one, calendar, d('2027-01-01'))).toEqual([]);
  });
});

describe('saved data', () => {
  it('reads back what it wrote', () => {
    const data = { ...empty(), onboarded: true, consentAt: 'x', periods: sample };
    expect(parse(serialize(data))).toEqual(data);
  });
  it('keeps a period that starts tomorrow, after a trip west', () => {
    const list = [...sample.slice(0, 3), p('2026-12-12', '2026-12-16', true)];
    expect(parse(serialize({ ...empty(), periods: list }))?.periods).toEqual(list);
    expect(outlook(list, TODAY, stats(list, usual))).toMatchObject({ kind: 'period', day: 1 });
  });
  it('lists the dates of the cycle that runs now', () => {
    const out = outlook(sample, TODAY, stats(sample, usual));
    if (out.kind !== 'waiting') throw new Error(out.kind);
    expect(cycleDays(out).map((c) => [c.phase, toISO(c.from), toISO(c.to)])).toEqual([
      ['menstrual', '2026-11-30', '2026-12-04'],
      ['follicular', '2026-12-05', '2026-12-12'],
      ['ovulation', '2026-12-13', '2026-12-15'],
      ['luteal', '2026-12-16', '2026-12-27'],
    ]);
  });
  it('writes a summary for a doctor', () => {
    expect(summary(sample, stats(sample, usual), TODAY)).toBe(
      [
        'My periods, 11 Dec 2026', '', 'Last period: 30 Nov – 4 Dec', 'Average period: 5 days', 'Average cycle: 28 days (27 to 29)', '',
        '30 Nov 2026: 5 days', '2 Nov 2026: 5 days, cycle 28 days', '4 Oct 2026: 5 days, cycle 29 days', '7 Sep 2026: 5 days, cycle 27 days',
      ].join('\n'),
    );
    expect(summary([], stats([], usual), TODAY)).toBe('');
  });
  it('refuses files that are not Ripple data', () => {
    const file = (periods: unknown) => JSON.stringify({ app: 'ripple', version: 1, periods });
    for (const bad of ['', '[]', '{}', file('x'), file([{ start: '2026-12-05', end: '2026-12-01' }])]) {
      expect(parse(bad)).toBeNull();
    }
    const overlap = [{ start: '2026-12-01', end: '2026-12-05' }, { start: '2026-12-04', end: '2026-12-06' }];
    expect(parse(file(overlap))).toBeNull();
  });
  it('ignores settings that are out of range', () => {
    const text = JSON.stringify({ app: 'ripple', version: 1, periods: [], settings: { cycleLen: 900, periodLen: 7, learn: 'yes', theme: 'red' } });
    expect(parse(text)?.settings).toMatchObject({ cycleLen: 28, periodLen: 7, learn: true, theme: 'auto' });
  });
});

describe('a dragged range', () => {
  it('stops at today and at the most days', () => {
    expect(fit(TODAY - 2, TODAY + 3, 14, TODAY)).toEqual({ start: TODAY - 2, end: TODAY, note: 'Up to today only' });
    expect(fit(TODAY, TODAY - 20, 14, TODAY)).toEqual({ start: TODAY - 13, end: TODAY, note: 'Up to 14 days' });
    expect(fit(TODAY - 5, TODAY - 8, 14, TODAY)).toEqual({ start: TODAY - 8, end: TODAY - 5, note: '' });
  });
  it('does not cut a long joined period', () => {
    const long = p('2026-10-01', '2026-10-20');
    expect(maxDays([long], long.start)).toBe(31);
    expect(maxDays([long], null)).toBe(14);
  });
});
